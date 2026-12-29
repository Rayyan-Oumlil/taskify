package gateway

import (
	"sync"
	"time"
)

// limiter is a fixed-window counter, per key and overall. It is in memory: one gateway instance.
type limiter struct {
	mu             sync.Mutex
	perKey, global int
	window         time.Duration
	started        time.Time
	total          int
	counts         map[string]int
}

func newLimiter(perKey, global int, window time.Duration) *limiter {
	return &limiter{perKey: perKey, global: global, window: window, counts: map[string]int{}}
}

func (l *limiter) allow(key string, now time.Time) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	if now.Sub(l.started) >= l.window {
		l.started, l.total, l.counts = now, 0, map[string]int{}
	}
	if l.counts[key] >= l.perKey || l.total >= l.global {
		return false
	}
	l.counts[key]++
	l.total++
	return true
}
