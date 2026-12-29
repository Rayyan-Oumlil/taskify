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
