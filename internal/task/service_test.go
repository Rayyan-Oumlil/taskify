package task

import "testing"

func TestValidate(t *testing.T) {
	ok := Task{Title: " Ship ", Assignee: "me", ProjectID: 1, Due: "2026-12-29"}
	got, err := validate(ok)
	if err != nil || got.Title != "Ship" {
		t.Fatalf("got %q %v", got.Title, err)
	}
	for name, bad := range map[string]Task{
		"blank title": {Title: " ", Assignee: "me", ProjectID: 1, Due: "2026-12-29"},
		"no project":  {Title: "a", Assignee: "me", Due: "2026-12-29"},
		"bad date":    {Title: "a", Assignee: "me", ProjectID: 1, Due: "tomorrow"},
		"no assignee": {Title: "a", ProjectID: 1, Due: "2026-12-29"},
	} {
		if _, err := validate(bad); err == nil {
			t.Errorf("%s accepted", name)
		}
	}
}

func TestApply(t *testing.T) {
	str := func(s string) *string { return &s }
	open := Task{ID: 1, Title: "Ship", Description: "d", Assignee: "me", ProjectID: 1, Due: "2026-12-29", Status: "pending"}

	done, err := apply(open, UpdateTaskRequest{Status: str("completed"), Today: "2026-12-30"})
	if err != nil || done.CompletedOn != "2026-12-30" || done.Title != "Ship" {
		t.Fatalf("complete: %+v %v", done, err)
	}
	renamed, err := apply(done, UpdateTaskRequest{Title: str(" Ship it "), Status: str("completed")})
	if err != nil || renamed.Title != "Ship it" || renamed.CompletedOn != "2026-12-30" {
		t.Fatalf("an edit must keep the completion date: %+v %v", renamed, err)
	}
	started, err := apply(done, UpdateTaskRequest{Status: str("in-progress")})
	if err != nil || started.CompletedOn != "" {
		t.Fatalf("reopen: %+v %v", started, err)
	}
	for name, bad := range map[string]UpdateTaskRequest{
		"blank title":         {Title: str(" ")},
		"bad date":            {Due: str("soon")},
		"unknown status":      {Status: str("paused")},
		"completed, no today": {Status: str("completed")},
	} {
		if _, err := apply(open, bad); err == nil {
			t.Errorf("%s accepted", name)
		}
	}
}
