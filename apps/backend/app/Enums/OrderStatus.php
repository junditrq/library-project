<?php

namespace App\Enums;

enum OrderStatus: string
{
    case Pending = 'pending';
    case Sent = 'sent';
    case Received = 'received';

    public function canTransitionTo(self $target): bool
    {
        return match ($this) {
            self::Pending => $target === self::Sent,
            self::Sent => $target === self::Received,
            self::Received => false,
        };
    }
}
