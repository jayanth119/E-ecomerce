from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions
from django.contrib.auth import get_user_model
from django.db.models import Sum, F
from apps.products.models import Product
from apps.orders.models import Order

User = get_user_model()

class DashboardMetricsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        total_revenue = Order.objects.aggregate(Sum('final_amount'))['final_amount__sum'] or 0
        total_orders = Order.objects.count()
        total_customers = User.objects.filter(role='CUSTOMER').count()
        total_products = Product.objects.count()
        
        low_stock_products = Product.objects.filter(stock__lte=F('minimum_stock')).count()

        sales_chart = [
            {"month": "Jan", "sales": 45000},
            {"month": "Feb", "sales": 32000},
            {"month": "Mar", "sales": 58000},
            {"month": "Apr", "sales": 89000},
            {"month": "May", "sales": 72000},
            {"month": "Jun", "sales": 125000},
        ]

        return Response({
            "metrics": {
                "revenue": float(total_revenue),
                "orders": total_orders,
                "customers": total_customers,
                "products": total_products,
                "low_stock_alerts": low_stock_products
            },
            "sales_chart": sales_chart
        })
