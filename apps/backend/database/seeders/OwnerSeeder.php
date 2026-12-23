<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class OwnerSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $name = config('library.owner.name');
        $phone = config('library.owner.phone');
        $password = config('library.owner.password');

        if (! is_string($phone) || trim($phone) === '') {
            throw new RuntimeException('LIBRARY_OWNER_PHONE must be set to seed the owner.');
        }

        if (! is_string($password) || $password === '') {
            throw new RuntimeException('LIBRARY_OWNER_PASSWORD must be set to seed the owner.');
        }

        $owner = User::query()->firstOrNew(['phone' => trim($phone)]);

        $owner->fill([
            'name' => is_string($name) && trim($name) !== '' ? trim($name) : 'Library Owner',
            'password' => $password,
        ]);
        $owner->role = UserRole::Owner;
        $owner->save();
    }
}
