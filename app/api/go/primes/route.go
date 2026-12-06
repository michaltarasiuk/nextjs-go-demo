package route

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"
)

// Counts primes below n by trial division: the same work as the TS route.
func GET(w http.ResponseWriter, r *http.Request) {
	n, err := strconv.Atoi(r.URL.Query().Get("n"))
	if err != nil {
		n = 2_000_000
	}
	start := time.Now()
	count := 0
	for i := 2; i < n; i++ {
		prime := true
		for d := 2; d*d <= i; d++ {
			if i%d == 0 {
				prime = false
				break
			}
		}
		if prime {
			count++
		}
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{
		"lang": "go", "n": n, "count": count,
		"ms": float64(time.Since(start).Microseconds()) / 1000,
	})
}
