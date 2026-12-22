# `php-typehuman`

PHP (Composer) integration for **TypeHuman (`.th`)** using the universal `th run --json` protocol.

## Usage

```php
<?php
require 'vendor/autoload.php';

use TypeHuman\Client;

$result = Client::runJson('examples/hello.th');
print_r($result['output']);
```

Requires `th` (`npm i -g typehuman` or `bin/th` on `PATH`).
