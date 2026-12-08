<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

/**
 * The development database (`make fresh`). The public exercise library comes
 * from outside and has its own command, `make exercises-import`; tests seed
 * nothing and use factories.
 */
class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * The fixed lists first, since exercises point to them; then the
     * development accounts, both admins: the demo one, and a second one to try
     * things on.
     */
    public function run(): void
    {
        $this->call([
            MuscleSeeder::class,
            EquipmentSeeder::class,
        ]);

        // Shorter than sign-up accepts: signing in does not check the length
        $this->admin('Demo', 'demo@atleoplan.local', 'atleoplan');
        $this->admin('Test User', 'test@example.com', 'password');
    }

    /**
     * An account already there is left alone: it may be in use, with a name or
     * a password of its own.
     */
    private function admin(string $name, string $email, string $password): void
    {
        if (User::where('email', $email)->exists()) {
            return;
        }

        User::factory()->admin()->create(compact('name', 'email', 'password'));
    }
}
