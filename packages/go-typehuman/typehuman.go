package typehuman

import (
	"encoding/json"
	"fmt"
	"os/exec"
)

type RunResult struct {
	OK           bool            `json:"ok"`
	File         string          `json:"file"`
	AstHash      string          `json:"astHash"`
	Capabilities map[string]any  `json:"capabilities"`
	Output       []string        `json:"output"`
}

// Run executes a .th file via `th run --json` and returns the structured result.
func Run(filePath string) (*RunResult, error) {
	cmd := exec.Command("th", "run", "--json", filePath)
	raw, err := cmd.CombinedOutput()
	if err != nil {
		return nil, fmt.Errorf("typehuman failed: %w (%s)", err, string(raw))
	}
	var res RunResult
	if err := json.Unmarshal(raw, &res); err != nil {
		return nil, fmt.Errorf("invalid JSON from th: %w", err)
	}
	return &res, nil
}
