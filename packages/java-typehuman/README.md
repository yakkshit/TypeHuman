# `java-typehuman`

Java integration for **TypeHuman (`.th`)** using the universal `th run --json` protocol.

## Usage

```java
import typehuman.TypeHuman;

public class Main {
    public static void main(String[] args) throws Exception {
        String json = TypeHuman.runJson("examples/hello.th");
        System.out.println(json);
    }
}
```

Requires `th` (`npm i -g typehuman` or `bin/th` on `PATH`).
