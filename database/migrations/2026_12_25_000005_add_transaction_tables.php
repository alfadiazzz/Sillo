<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bundles', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->boolean('is_visible')->default(true);
            $table->timestamps();
        });

        Schema::create('bundle_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bundle_id')->constrained()->cascadeOnDelete();
            $table->foreignId('perfume_id')->constrained()->cascadeOnDelete();
            $table->unique(['bundle_id', 'perfume_id']);
        });

        Schema::create('vouchers', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('type', 20);
            $table->unsignedInteger('value')->comment('persen atau rupiah, sesuai type');
            $table->unsignedInteger('max_discount')->nullable()->comment('rupiah');
            $table->unsignedInteger('min_purchase')->default(0)->comment('rupiah');
            $table->unsignedInteger('quota')->nullable();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->uuid('checkout_key')->nullable()->unique()->after('number');
            $table->string('name')->default('');
            $table->string('email')->default('')->index();
            $table->string('phone', 20)->default('');
            $table->text('address')->nullable();
            $table->string('address_note')->nullable();
            $table->unsignedBigInteger('destination_id')->nullable();
            $table->string('destination_label')->default('');
            $table->string('courier', 40)->nullable()->comment('kode kurir dan layanan, misalnya jne:REG');
            $table->string('courier_name')->nullable();
            $table->string('courier_etd', 40)->nullable();
            $table->unsignedInteger('weight')->default(0)->comment('gram');
            $table->unsignedInteger('items_total')->default(0)->comment('rupiah, sebelum potongan');
            $table->unsignedInteger('pack_discount')->default(0);
            $table->unsignedInteger('voucher_discount')->default(0);
            $table->string('voucher_code', 30)->nullable();
            $table->unsignedInteger('shipping_cost')->default(0);
            $table->unsignedInteger('total')->default(0);
            $table->unsignedInteger('payment_fee')->default(0);
            $table->text('admin_note')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('paid_at')->nullable()->index();
            $table->timestamp('shipped_at')->nullable();
        });

        // Modal dicatat per decant, karena dua decant dalam satu item bisa berasal dari botol yang berbeda.
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropColumn('unit_cost');
            $table->unsignedInteger('discount')->default(0)->comment('rupiah, bagian item ini dari semua potongan');
            $table->unsignedInteger('payment_fee')->default(0)->comment('rupiah, bagian item ini dari biaya pembayaran');
            $table->unsignedTinyInteger('pack')->nullable()->comment('nomor paket coba di dalam pesanan');
        });

        Schema::table('bottle_allocations', function (Blueprint $table) {
            $table->unsignedInteger('cost')->default(0)->comment('rupiah, modal decant saat dipesan');
        });

        Schema::create('voucher_uses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('voucher_id')->constrained()->restrictOnDelete();
            $table->foreignId('order_id')->unique()->constrained()->cascadeOnDelete();
            $table->timestamp('created_at');
        });

        Schema::create('order_status_changes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('status', 20);
            $table->string('note')->nullable();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('created_at');
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained()->restrictOnDelete();
            $table->string('token')->nullable();
            $table->string('redirect_url')->nullable();
            $table->string('transaction_id')->nullable();
            $table->string('method', 40)->nullable();
            $table->string('status', 30)->nullable()->comment('status transaksi terakhir dari Midtrans');
            $table->unsignedInteger('refund_amount')->nullable();
            $table->string('refund_reference')->nullable();
            $table->timestamp('refunded_at')->nullable();
            $table->timestamps();
        });

        Schema::create('payment_notifications', function (Blueprint $table) {
            $table->id();
            $table->string('event_key', 64)->unique();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->json('payload');
            $table->string('problem')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('shipments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained()->restrictOnDelete();
            $table->string('courier', 40);
            $table->string('courier_name');
            $table->string('tracking_number', 60);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['shipments', 'payment_notifications', 'payments', 'order_status_changes', 'voucher_uses'] as $table) {
            Schema::dropIfExists($table);
        }

        Schema::table('bottle_allocations', fn (Blueprint $table) => $table->dropColumn('cost'));
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropColumn(['discount', 'payment_fee', 'pack']);
            $table->unsignedInteger('unit_cost')->nullable();
        });
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn([
            'checkout_key', 'name', 'email', 'phone', 'address', 'address_note', 'destination_id', 'destination_label',
            'courier', 'courier_name', 'courier_etd', 'weight', 'items_total', 'pack_discount', 'voucher_discount',
            'voucher_code', 'shipping_cost', 'total', 'payment_fee', 'admin_note', 'expires_at', 'paid_at', 'shipped_at',
        ]));

        foreach (['vouchers', 'bundle_items', 'bundles'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
