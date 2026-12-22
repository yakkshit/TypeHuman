# `go-typehuman`

Go integration for **TypeHuman (`.th`)** using the universal `th run --json` protocol.

## Usage

```go
package main

import (
	"fmt"
	"github.com/yakkshit/TypeHuman/packages/go-typehuman"
)

func main() {
	res, err := typehuman.Run("examples/hello.th")
	if err != nil {
		panic(err)
	}
	fmt.Println(res.Output)
}
```

Requires `th` (`npm i -g typehuman` or `bin/th` on `PATH`).
