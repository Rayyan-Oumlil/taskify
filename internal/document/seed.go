package document

import (
	"bytes"
	"fmt"
	"image"
	"image/color"
	"image/draw"
	"image/png"
	"strings"

	"taskapp/pkg/demo"
)

const apiNotes = `# API notes

Every request carries the session token.

- GET /state returns the whole workspace
- POST /tasks adds a task
- PUT /tasks/:id changes only the fields you send
- DELETE /tasks/:id can be undone for ten minutes
`

// Seed adds the sample files. Project ids: event planning, breakfast plan, website redesign.
func (s *Service) Seed(workspace string, req demo.SeedRequest) error {
	today, err := demo.Date("today", req.Today)
	if err != nil {
		return err
	}
	if len(req.Projects) != 3 {
		return demo.Invalid("expected three projects")
	}
	if err := s.repo.DeleteExpired(); err != nil {
		return err
	}
	sketch, err := landingSketch()
	if err != nil {
		return err
	}
	event, website := req.Projects[0], req.Projects[2]
	for _, d := range []Document{
		{Name: "Launch plan.pdf", Owner: "ar", Contents: onePagePDF("Launch plan", "Monday: tell the team", "Tuesday: publish the page", "Wednesday: answer questions", "Friday: look at the numbers"), ProjectID: event, Added: req.Today},
		{Name: "Landing page sketch.png", Owner: "os", Contents: sketch, ProjectID: website, Added: demo.Day(today, -1)},
		{Name: "API notes.md", Owner: "mb", Contents: []byte(apiNotes), ProjectID: website, Added: demo.Day(today, -8)},
	} {
		d.Size = int64(len(d.Contents))
		if _, err := s.repo.Create(workspace, d); err != nil {
			return err
		}
	}
	return nil
}

// landingSketch draws a simple wireframe: a header, a headline, a button and three cards.
func landingSketch() ([]byte, error) {
	page := image.NewRGBA(image.Rect(0, 0, 800, 500))
	box := func(x0, y0, x1, y1 int, c color.RGBA) {
		draw.Draw(page, image.Rect(x0, y0, x1, y1), image.NewUniform(c), image.Point{}, draw.Src)
	}
	white, light, grey, blue := color.RGBA{255, 255, 255, 255}, color.RGBA{243, 244, 246, 255}, color.RGBA{209, 213, 219, 255}, color.RGBA{37, 99, 235, 255}
	box(0, 0, 800, 500, white)
	box(0, 0, 800, 50, light)
	box(24, 16, 120, 34, blue)
	box(120, 110, 680, 140, grey)
	box(220, 156, 580, 176, grey)
	box(320, 200, 480, 240, blue)
	for x := 40; x < 760; x += 250 {
		box(x, 300, x+220, 450, light)
		box(x+20, 320, x+120, 336, grey)
		box(x+20, 350, x+200, 360, grey)
		box(x+20, 370, x+180, 380, grey)
	}
	var out bytes.Buffer
	err := png.Encode(&out, page)
	return out.Bytes(), err
}

// onePagePDF writes a title and lines of plain text. They must not contain parentheses or backslashes.
func onePagePDF(title string, lines ...string) []byte {
	text := fmt.Sprintf("BT /F1 24 Tf 72 720 Td (%s) Tj /F1 14 Tf 0 -20 Td", title)
	for _, line := range lines {
		text += fmt.Sprintf(" 0 -26 Td (%s) Tj", line)
	}
	text += " ET"
	var out strings.Builder
	out.WriteString("%PDF-1.4\n")
	objects := []string{
		"<< /Type /Catalog /Pages 2 0 R >>",
		"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
		"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
		fmt.Sprintf("<< /Length %d >>\nstream\n%s\nendstream", len(text), text),
		"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
	}
	offsets := make([]int, len(objects))
	for i, object := range objects {
		offsets[i] = out.Len()
		fmt.Fprintf(&out, "%d 0 obj\n%s\nendobj\n", i+1, object)
	}
	index := out.Len()
	fmt.Fprintf(&out, "xref\n0 %d\n0000000000 65535 f \n", len(objects)+1)
	for _, offset := range offsets {
		fmt.Fprintf(&out, "%010d 00000 n \n", offset)
	}
	fmt.Fprintf(&out, "trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n", len(objects)+1, index)
	return []byte(out.String())
}
