package document

import (
	"bytes"
	"fmt"
	"image/png"
	"strings"
	"testing"
)

func TestSampleFilesAreReal(t *testing.T) {
	sketch, err := landingSketch()
	if err != nil {
		t.Fatal(err)
	}
	if _, err := png.Decode(bytes.NewReader(sketch)); err != nil {
		t.Errorf("sketch: %v", err)
	}
	pdf := string(onePagePDF("Title", "one", "two"))
	for i := 1; i <= 5; i++ {
		object := strings.Index(pdf, fmt.Sprintf("%d 0 obj", i))
		if object < 0 || !strings.Contains(pdf, fmt.Sprintf("%010d 00000 n", object)) {
			t.Errorf("object %d is not where the index says", i)
		}
	}
}
