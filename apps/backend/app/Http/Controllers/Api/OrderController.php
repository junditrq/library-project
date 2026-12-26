<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Models\Book;
use App\Models\BorrowOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    // عرض الطلبيات: صاحب المكتبة بيشوف الكل، والمستعير بيشوف طلبياته بس
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = $user->role === UserRole::Owner
            ? BorrowOrder::query()->with(['borrower', 'items.book.translations'])
            : $user->borrowOrders()->with(['items.book.translations']);

        $orders = $query->latest()->get();

        return response()->json([
            'data' => $orders,
        ]);
    }

    // عرض تفاصيل طلبية محددة (فقط لصاحب المكتبة أو صاحب الطلبية نفسه)
    public function show(Request $request, BorrowOrder $order): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== UserRole::Owner && $order->borrower_id !== $user->id) {
            return response()->json([
                'message' => 'Forbidden. You cannot view this order.',
            ], 403);
        }

        $order->load(['borrower', 'items.book.translations']);

        return response()->json([
            'data' => $order,
        ]);
    }

    // إنشاء طلبية جديدة بعدة كتب ومواعيد إرجاع
    public function store(StoreOrderRequest $request): JsonResponse
    {
        $data = $request->validated();

        $order = DB::transaction(function () use ($request, $data) {
            $bookIds = array_column($data['items'], 'book_id');
            $books = Book::whereIn('id', $bookIds)->get()->keyBy('id');

            // تأكد أولاً إن الكمية المطلوبة متوفرة لكل كتاب
            foreach ($data['items'] as $index => $item) {
                $book = $books->get($item['book_id']);

                if ($book->available_quantity < $item['quantity']) {
                    throw ValidationException::withMessages([
                        "items.{$index}.quantity" => [
                            "Not enough copies available for book ID {$book->id}. Available: {$book->available_quantity}.",
                        ],
                    ]);
                }
            }

            // إنشاء الطلبية عبر العلاقة ليتعبى borrower_id أوتوماتيكياً
            $order = $request->user()->borrowOrders()->create([
                'status' => OrderStatus::Pending,
                'payment_status' => PaymentStatus::Unpaid,
                'delivery_address' => $data['delivery_address'],
                'payment_method' => $data['payment_method'],
            ]);

            // إضافة عناصر الطلبية مع تثبيت سعر الكتاب وقت الطلب
            foreach ($data['items'] as $item) {
                $book = $books->get($item['book_id']);

                $order->items()->create([
                    'book_id' => $book->id,
                    'quantity' => $item['quantity'],
                    'return_date' => $item['return_date'],
                    'unit_price' => $book->price,
                ]);
            }

            return $order->load(['borrower', 'items.book.translations']);
        });

        return response()->json([
            'message' => 'Order created successfully',
            'data' => $order,
        ], 201);
    }

    // تغيير حالة الطلب (pending -> sent -> received) مع خصم الكمية عند التحويل إلى sent
    public function updateStatus(Request $request, BorrowOrder $order): JsonResponse
    {
        if ($request->user()->role !== UserRole::Owner) {
            return response()->json([
                'message' => 'Forbidden. Only the library owner can update order status.',
            ], 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::enum(OrderStatus::class)],
        ]);

        $newStatus = OrderStatus::from($validated['status']);

        if (!$order->status->canTransitionTo($newStatus)) {
            return response()->json([
                'message' => "Cannot transition order status from '{$order->status->value}' to '{$newStatus->value}'.",
            ], 422);
        }

        DB::transaction(function () use ($order, $newStatus) {
            // خصم الكمية الأوتوماتيكي عند انتقال الطلب إلى "تم الإرسال"
            if ($newStatus === OrderStatus::Sent) {
                $order->load('items');

                foreach ($order->items as $item) {
                    $book = Book::lockForUpdate()->findOrFail($item->book_id);

                    if ($book->available_quantity < $item->quantity) {
                        throw ValidationException::withMessages([
                            'status' => [
                                "Not enough stock to send book ID {$book->id}. Available: {$book->available_quantity}, Requested: {$item->quantity}.",
                            ],
                        ]);
                    }

                    $book->decrement('available_quantity', $item->quantity);
                }
            }

            $order->update(['status' => $newStatus]);
        });

        return response()->json([
            'message' => 'Order status updated successfully',
            'data' => $order->fresh(['borrower', 'items.book.translations']),
        ]);
    }

    // تغيير حالة الدفع (unpaid / paid) لصاحب المكتبة فقط
    public function updatePaymentStatus(Request $request, BorrowOrder $order): JsonResponse
    {
        if ($request->user()->role !== UserRole::Owner) {
            return response()->json([
                'message' => 'Forbidden. Only the library owner can update payment status.',
            ], 403);
        }

        $validated = $request->validate([
            'payment_status' => ['required', Rule::enum(PaymentStatus::class)],
        ]);

        $order->update([
            'payment_status' => PaymentStatus::from($validated['payment_status']),
        ]);

        return response()->json([
            'message' => 'Payment status updated successfully',
            'data' => $order->fresh(['borrower', 'items.book.translations']),
        ]);
    }
}
