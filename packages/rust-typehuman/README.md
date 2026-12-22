# `typehuman` (Rust Crate)

Inbound Rust integration for **TypeHuman (`.th`)** — call `.th` files from any existing Rust application.

## Usage

```rust
fn main() {
    let json = typehuman::run_json("examples/hello.th").expect("th failed");
    println!("{json}");
}
```

*(For **outbound** Rust inside a `.th` file, use `rust.run("println!(\"fast\");")` directly inside `.th`.)*
