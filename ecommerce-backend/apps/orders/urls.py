from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.orders.views import AddressViewSet, CouponViewSet, CartViewSet, WishlistViewSet, OrderViewSet

router = DefaultRouter()
router.register('addresses', AddressViewSet, basename='address')
router.register('coupons', CouponViewSet, basename='coupon')
router.register('cart', CartViewSet, basename='cart')
router.register('wishlist', WishlistViewSet, basename='wishlist')
router.register('orders', OrderViewSet, basename='order')

urlpatterns = [
    path('', include(router.urls)),
]
