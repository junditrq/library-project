<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    public function translations(): HasMany
    {
        return $this->hasMany(CategoryTranslation::class);
    }

    public function books(): HasMany
    {
        return $this->hasMany(Book::class);
    }
}
