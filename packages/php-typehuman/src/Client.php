<?php

declare(strict_types=1);

namespace TypeHuman;

use RuntimeException;

/**
 * Thin PHP (Composer) integration for TypeHuman (.th).
 */
final class Client
{
    public static function runJson(string $filePath): array
    {
        $escaped = escapeshellarg($filePath);
        $output = [];
        $exitCode = 0;
        exec("th run --json {$escaped} 2>&1", $output, $exitCode);
        $raw = implode("\n", $output);

        if ($exitCode !== 0) {
            throw new RuntimeException("TypeHuman failed ({$exitCode}): {$raw}");
        }

        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            throw new RuntimeException("Invalid JSON from th: {$raw}");
        }
        return $decoded;
    }
}
