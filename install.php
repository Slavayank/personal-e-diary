<?php

if (PHP_SAPI !== 'cli') {
    exit(1);
}
chdir(__DIR__);
if (! is_file('vendor/autoload.php')) {
    fwrite(STDERR, "Run composer install first.\n");
    exit(1);
}
if (! extension_loaded('pdo_sqlite')) {
    fwrite(STDERR, "Enable pdo_sqlite.\n");
    exit(1);
}
if (! file_exists('.env')) {
    copy('.env.example', '.env');
    chmod('.env', 0600);
}
function artisan(string $command): void
{
    passthru(escapeshellarg(PHP_BINARY).' artisan '.$command, $exit);
    if ($exit) {
        exit($exit);
    }
}
if (preg_match('/^APP_KEY=\s*$/m', file_get_contents('.env'))) {
    artisan('key:generate --force');
}
if (! file_exists('database/database.sqlite')) {
    touch('database/database.sqlite');
}
artisan('migrate --force');
echo "First owner: php artisan diary:setup-token\n";
