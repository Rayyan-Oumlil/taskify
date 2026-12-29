package task

import (
	"time"

	"taskapp/pkg/demo"
)

// Seed fills a new workspace. Project ids come from the project service, in order:
// event planning, breakfast plan, website redesign.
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
	event, breakfast, website := req.Projects[0], req.Projects[1], req.Projects[2]
	task := func(title string, project int, assignee, status, priority string, due int, description string) Task {
		t := Task{Title: title, ProjectID: project, Assignee: assignee, Status: status, Priority: priority, Due: demo.Day(today, due), Description: description,
			Checklist: []Step{}, Comments: []Comment{}}
		if status == "completed" {
			t.CompletedOn = req.Today
		}
		return t
	}
	landing := task("Design the landing page", website, "zj", "in-progress", "high", 0, "One clear goal per screen. Share a draft with the team before polishing.")
	landing.Checklist = []Step{{Text: "Agree on the one goal", Done: true}, {Text: "Sketch the first screen", Done: true}, {Text: "Share the draft with the team"}}
	landing.Comments = []Comment{{Author: "mb", Text: "The first sketch reads well on a phone. Can the button be higher?", At: time.Now().UTC().Add(-2 * time.Hour)}}
	for _, t := range []Task{
		landing,
		task("Fix icons on dark backgrounds", website, "ar", "in-progress", "medium", -1, "Some icons disappear on dark backgrounds. Swap them for shapes that stay readable at 16px."),
		task("Plan the launch week", event, "lg", "pending", "high", 1, "Pick the day, the announcement and who answers questions."),
		task("Book the breakfast venue", breakfast, "os", "pending", "medium", 2, "Room for twelve, close to the office."),
		task("Draft the welcome email", website, "mb", "pending", "low", 3, "Short, friendly, one link."),
		task("Return the package", event, "lg", "completed", "low", 0, ""),
		task("Update the user guide", website, "ar", "completed", "medium", 0, ""),
	} {
		if _, err := s.repo.Create(workspace, t); err != nil {
			return err
		}
	}
	for _, n := range []Note{
		{Title: "Landing page for website", Body: "Decide its one goal first."},
		{Title: "Icons on dark backgrounds", Body: "Keep shapes readable when small."},
	} {
		if _, err := s.repo.CreateNote(workspace, n); err != nil {
			return err
		}
	}
	return nil
}
