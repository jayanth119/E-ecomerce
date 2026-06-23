from rest_framework import viewsets, permissions, status, decorators
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from apps.orders.models import Address, Coupon, Cart, CartItem, Wishlist, Order, OrderItem, Payment
from apps.products.models import Product, ProductVariant, EquipmentOption
from apps.orders.serializers import (
    AddressSerializer, CouponSerializer, CartSerializer,
    WishlistSerializer, OrderSerializer
)
from decimal import Decimal

class AddressViewSet(viewsets.ModelViewSet):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class CouponViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Coupon.objects.filter(is_active=True)
    serializer_class = CouponSerializer
    permission_classes = [permissions.IsAuthenticated]

    @decorators.action(detail=False, methods=['post'], url_path='validate')
    def validate_coupon(self, request):
        code = request.data.get('code')
        if not code:
            return Response({"detail": "Coupon code is required."}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            coupon = Coupon.objects.get(code=code, is_active=True)
        except Coupon.DoesNotExist:
            return Response({"detail": "Coupon not found."}, status=status.HTTP_404_NOT_FOUND)

        if coupon.expiry < timezone.now():
            return Response({"detail": "Coupon has expired."}, status=status.HTTP_400_BAD_REQUEST)
            
        return Response({
            "code": coupon.code,
            "discount_type": coupon.discount_type,
            "discount_value": coupon.discount_value,
            "min_order_value": coupon.min_order_value
        }, status=status.HTTP_200_OK)

class CartViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def get_cart(self, user):
        cart, _ = Cart.objects.get_or_create(user=user)
        return cart

    def list(self, request):
        cart = self.get_cart(request.user)
        serializer = CartSerializer(cart)
        return Response(serializer.data)

    @decorators.action(detail=False, methods=['post'], url_path='add')
    def add_item(self, request):
        cart = self.get_cart(request.user)
        product_id = request.data.get('product_id')
        variant_id = request.data.get('variant_id')
        quantity = int(request.data.get('quantity', 1))
        equipment_option_ids = request.data.get('equipment_option_ids', [])

        product = get_object_or_404(Product, id=product_id)
        variant = None
        if variant_id:
            variant = get_object_or_404(ProductVariant, id=variant_id, product=product)

        # Resolve equipment options
        selected_options = list(EquipmentOption.objects.filter(id__in=equipment_option_ids))

        # Look for a cart item matching product, variant, and exact options
        matched_item = None
        existing_items = CartItem.objects.filter(cart=cart, product=product, variant=variant)
        for item in existing_items:
            item_options = list(item.equipment_options.all())
            if set(item_options) == set(selected_options):
                matched_item = item
                break

        if matched_item:
            matched_item.quantity += quantity
            matched_item.save()
        else:
            matched_item = CartItem.objects.create(
                cart=cart,
                product=product,
                variant=variant,
                quantity=quantity
            )
            if selected_options:
                matched_item.equipment_options.set(selected_options)

        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @decorators.action(detail=False, methods=['post'], url_path='update')
    def update_item(self, request):
        cart = self.get_cart(request.user)
        cart_item_id = request.data.get('cart_item_id') or request.data.get('id')
        quantity = int(request.data.get('quantity'))

        if quantity <= 0:
            return Response({"detail": "Quantity must be greater than zero."}, status=status.HTTP_400_BAD_REQUEST)

        if cart_item_id:
            item = get_object_or_404(CartItem, cart=cart, id=cart_item_id)
        else:
            product_id = request.data.get('product_id')
            variant_id = request.data.get('variant_id')
            kwargs = {'cart': cart, 'product_id': product_id}
            if variant_id:
                kwargs['variant_id'] = variant_id
            else:
                kwargs['variant_id__isnull'] = True
            item = get_object_or_404(CartItem, **kwargs)

        item.quantity = quantity
        item.save()

        serializer = CartSerializer(cart)
        return Response(serializer.data)

    @decorators.action(detail=False, methods=['post'], url_path='remove')
    def remove_item(self, request):
        cart = self.get_cart(request.user)
        cart_item_id = request.data.get('cart_item_id') or request.data.get('id')

        if cart_item_id:
            item = get_object_or_404(CartItem, cart=cart, id=cart_item_id)
        else:
            product_id = request.data.get('product_id')
            variant_id = request.data.get('variant_id')
            kwargs = {'cart': cart, 'product_id': product_id}
            if variant_id:
                kwargs['variant_id'] = variant_id
            else:
                kwargs['variant_id__isnull'] = True
            item = get_object_or_404(CartItem, **kwargs)

        item.delete()

        serializer = CartSerializer(cart)
        return Response(serializer.data)

class WishlistViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def get_wishlist(self, user):
        wishlist, _ = Wishlist.objects.get_or_create(user=user)
        return wishlist

    def list(self, request):
        wishlist = self.get_wishlist(request.user)
        serializer = WishlistSerializer(wishlist)
        return Response(serializer.data)

    @decorators.action(detail=False, methods=['post'], url_path='add')
    def add_product(self, request):
        wishlist = self.get_wishlist(request.user)
        product_id = request.data.get('product_id')
        product = get_object_or_404(Product, id=product_id)
        wishlist.products.add(product)
        serializer = WishlistSerializer(wishlist)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @decorators.action(detail=False, methods=['post'], url_path='remove')
    def remove_product(self, request):
        wishlist = self.get_wishlist(request.user)
        product_id = request.data.get('product_id')
        product = get_object_or_404(Product, id=product_id)
        wishlist.products.remove(product)
        serializer = WishlistSerializer(wishlist)
        return Response(serializer.data)

class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role in ['ADMIN', 'SUPER_ADMIN'] or user.is_staff:
            return Order.objects.all().prefetch_related('items')
        return Order.objects.filter(user=user).prefetch_related('items')

    def update(self, request, *args, **kwargs):
        # Only admin users can update orders
        user = request.user
        if not (user.role in ['ADMIN', 'SUPER_ADMIN'] or user.is_staff):
            return Response({"detail": "Only administrators can update order status."}, status=status.HTTP_403_FORBIDDEN)
        return super().update(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        user = request.user
        cart = get_object_or_404(Cart, user=user)
        if not cart.items.exists():
            return Response({"detail": "Cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

        address_id = request.data.get('address_id')
        address = get_object_or_404(Address, id=address_id, user=user)

        coupon_code = request.data.get('coupon_code')
        coupon = None
        if coupon_code:
            try:
                coupon = Coupon.objects.get(code=coupon_code, is_active=True, expiry__gt=timezone.now())
            except Coupon.DoesNotExist:
                pass

        # Calculations
        total_amount = Decimal('0.00')
        for item in cart.items.all():
            base_price = item.variant.price if item.variant else item.product.price
            options_sum = sum(opt.price for opt in item.equipment_options.all())
            item_total_price = base_price + Decimal(str(options_sum))
            total_amount += item_total_price * item.quantity

        tax_amount = total_amount * Decimal('0.18')
        shipping_cost = Decimal('0.00') if total_amount > Decimal('1000.00') else Decimal('100.00')
        
        discount_amount = Decimal('0.00')
        if coupon:
            if coupon.discount_type == 'PERCENTAGE':
                discount_amount = total_amount * (coupon.discount_value / Decimal('100.00'))
            else:
                discount_amount = coupon.discount_value

        final_amount = total_amount + tax_amount + shipping_cost - discount_amount

        # Create Order
        order = Order.objects.create(
            user=user,
            address=address,
            coupon=coupon,
            total_amount=total_amount,
            tax_amount=tax_amount,
            shipping_cost=shipping_cost,
            discount_amount=discount_amount,
            final_amount=final_amount,
            status=Order.StatusChoices.CONFIRMED
        )

        # Create Order Items and decrease stock
        for item in cart.items.all():
            base_price = item.variant.price if item.variant else item.product.price
            options_sum = sum(opt.price for opt in item.equipment_options.all())
            item_total_price = base_price + Decimal(str(options_sum))
            
            order_item = OrderItem.objects.create(
                order=order,
                product=item.product,
                variant=item.variant,
                quantity=item.quantity,
                price=item_total_price,
                subtotal=item_total_price * item.quantity
            )
            if item.equipment_options.exists():
                order_item.equipment_options.set(item.equipment_options.all())
                
            # Decrease stock
            if item.variant:
                item.variant.stock = max(0, item.variant.stock - item.quantity)
                item.variant.save()
            else:
                item.product.stock = max(0, item.product.stock - item.quantity)
                item.product.save()

        # Create simulated payment
        Payment.objects.create(
            order=order,
            payment_method=request.data.get('payment_method', 'COD'),
            status='COMPLETED',
            amount=final_amount
        )

        # Empty Cart
        cart.items.all().delete()

        serializer = self.get_serializer(order)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
