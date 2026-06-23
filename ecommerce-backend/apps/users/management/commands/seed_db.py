from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
from apps.products.models import Category, Brand, Product, ProductVariant, EquipmentOption
from apps.orders.models import Coupon, Address, Cart

User = get_user_model()

class Command(BaseCommand):
    help = 'Seeds the database with categories, brands, products, users, and coupons.'

    def handle(self, *args, **options):
        self.stdout.write('Seeding database...')

        # 1. Create Users
        admin_email = 'admin@precare.com'
        if not User.objects.filter(email=admin_email).exists():
            admin = User.objects.create_superuser(
                email=admin_email,
                name='Admin User',
                password='AdminPassword123'
            )
            self.stdout.write(f'Created Super Admin: {admin_email}')
        else:
            self.stdout.write(f'Super Admin {admin_email} already exists.')

        customer_email = 'customer@precare.com'
        if not User.objects.filter(email=customer_email).exists():
            customer = User.objects.create_user(
                email=customer_email,
                name='Customer User',
                password='CustomerPassword123',
                role='CUSTOMER'
            )
            # Create a default address and cart for the customer
            Address.objects.create(
                user=customer,
                name='Customer Home',
                phone='9876543210',
                house_no='Flat 402, Block A',
                city='Bangalore',
                state='Karnataka',
                pincode='560001',
                country='India',
                address_type='HOME'
            )
            Cart.objects.create(user=customer)
            self.stdout.write(f'Created Customer User: {customer_email}')
        else:
            self.stdout.write(f'Customer User {customer_email} already exists.')

        # 2. Create Brands
        b_espressif, _ = Brand.objects.get_or_create(
            name='Espressif Systems', slug='espressif',
            defaults={'description': 'Leader in WiFi and Bluetooth IoT microcontrollers.'}
        )
        b_ti, _ = Brand.objects.get_or_create(
            name='Texas Instruments', slug='ti',
            defaults={'description': 'Pioneer in analog chips and operational amplifiers.'}
        )
        b_rpi, _ = Brand.objects.get_or_create(
            name='Raspberry Pi', slug='raspberrypi',
            defaults={'description': 'Single board computers and microcontroller boards.'}
        )
        b_arduino, _ = Brand.objects.get_or_create(
            name='Arduino', slug='arduino',
            defaults={'description': 'Open-source electronics prototyping platform.'}
        )

        # 3. Create Categories
        c_mcu, _ = Category.objects.get_or_create(
            name='Microcontrollers', slug='microcontrollers', defaults={'icon': 'cpu'}
        )
        c_semis, _ = Category.objects.get_or_create(
            name='ICs & Semiconductors', slug='semiconductors', defaults={'icon': 'layers'}
        )
        c_sensors, _ = Category.objects.get_or_create(
            name='Sensors', slug='sensors', defaults={'icon': 'activity'}
        )
        c_passives, _ = Category.objects.get_or_create(
            name='Passives', slug='passives', defaults={'icon': 'zap'}
        )

        # 4. Create Products
        p1, _ = Product.objects.get_or_create(
            sku='ESP32-WROOM-32D',
            defaults={
                'name': 'ESP32-WROOM-32D Development Board',
                'slug': 'esp32-wroom-32d',
                'short_description': 'Powerful WiFi+BT+BLE MCU module for IoT applications.',
                'description': 'The ESP32-WROOM-32D is a powerful, generic Wi-Fi+BT+BLE MCU module that targets a wide variety of applications, ranging from low-power sensor networks to the most demanding tasks.',
                'brand': b_espressif,
                'category': c_mcu,
                'price': 349.00,
                'stock': 50,
                'minimum_stock': 5,
                'is_featured': True,
                'specifications': {
                    'Voltage': '3.3V',
                    'Wireless': 'WiFi & Bluetooth',
                    'Frequency': '240 MHz',
                    'Mount Type': 'Through Hole'
                }
            }
        )

        p2, _ = Product.objects.get_or_create(
            sku='RPI5-8GB',
            defaults={
                'name': 'Raspberry Pi 5 (8GB RAM)',
                'slug': 'raspberry-pi-5-8gb',
                'short_description': 'The latest generation of the single-board computer.',
                'description': 'Featuring a 2.4GHz quad-core 64-bit Arm Cortex-A76 CPU, Raspberry Pi 5 delivers a 2-3x increase in CPU performance relative to Raspberry Pi 4.',
                'brand': b_rpi,
                'category': c_mcu,
                'price': 7499.00,
                'stock': 20,
                'minimum_stock': 2,
                'is_featured': True,
                'is_best_seller': True,
                'specifications': {
                    'Voltage': '5.1V',
                    'RAM': '8GB LPDDR4X',
                    'Processor': 'Broadcom BCM2712',
                    'Interface': 'Dual 4K HDMI'
                }
            }
        )

        p3, _ = Product.objects.get_or_create(
            sku='LM358-DIP8',
            defaults={
                'name': 'LM358 Dual Operational Amplifier',
                'slug': 'lm358-op-amp',
                'short_description': 'Standard dual op-amp chip in DIP-8 package.',
                'description': 'The LM358 series consists of two independent, high-gain, internally frequency compensated operational amplifiers designed to operate from a single power supply over a wide range of voltages.',
                'brand': b_ti,
                'category': c_semis,
                'price': 12.00,
                'stock': 200,
                'minimum_stock': 10,
                'specifications': {
                    'Package Type': 'DIP-8',
                    'Voltage Range': '3V to 32V',
                    'Pin Count': 8,
                    'Mount Type': 'Through Hole'
                }
            }
        )

        # Create Variants for LM358
        ProductVariant.objects.get_or_create(
            product=p3,
            sku='LM358-SOP8',
            defaults={
                'price': 15.00,
                'stock': 150,
                'specifications': {'Package Type': 'SOP-8', 'Mount Type': 'Surface Mount'}
            }
        )

        p4, _ = Product.objects.get_or_create(
            sku='ARD-UNO-R4-WF',
            defaults={
                'name': 'Arduino Uno R4 WiFi',
                'slug': 'arduino-uno-r4-wifi',
                'short_description': 'Arduino Uno with Renesas RA4M1 and ESP32-S3 onboard.',
                'description': 'The Arduino UNO R4 WiFi merges the RA4M1 microprocessor from Renesas with the ESP32-S3 from Espressif, creating an all-in-one prototyping experience for makers.',
                'brand': b_arduino,
                'category': c_mcu,
                'price': 2450.00,
                'stock': 35,
                'minimum_stock': 3,
                'is_featured': True,
                'specifications': {
                    'Voltage': '5V',
                    'Microcontroller': 'Renesas RA4M1',
                    'Wireless': 'ESP32-S3 onboard',
                    'Interface': 'USB Type-C'
                }
            }
        )

        # 5. Create Coupons
        expiry_date = timezone.now() + timedelta(days=30)
        Coupon.objects.get_or_create(
            code='ELECTRO10',
            defaults={
                'discount_type': 'PERCENTAGE',
                'discount_value': 10.00,
                'min_order_value': 500.00,
                'usage_limit': 100,
                'expiry': expiry_date,
                'is_active': True
            }
        )
        Coupon.objects.get_or_create(
            code='FREE50',
            defaults={
                'discount_type': 'FIXED',
                'discount_value': 50.00,
                'min_order_value': 200.00,
                'usage_limit': 100,
                'expiry': expiry_date,
                'is_active': True
            }
        )

        # 6. Create Equipment Options
        opt_calibration, _ = EquipmentOption.objects.get_or_create(
            name="Calibration Service",
            defaults={"price": 500.00, "description": "Professional multi-point calibration with physical certificate."}
        )
        opt_soldering, _ = EquipmentOption.objects.get_or_create(
            name="Pin Header Soldering",
            defaults={"price": 150.00, "description": "Pre-soldered standard male pin headers on breakout pins."}
        )
        opt_casing, _ = EquipmentOption.objects.get_or_create(
            name="Premium Protective Casing",
            defaults={"price": 299.00, "description": "Custom clear acrylic housing to protect circuit board."}
        )

        p1.equipment_options.set([opt_soldering, opt_casing])
        p4.equipment_options.set([opt_calibration, opt_casing])

        self.stdout.write(self.style.SUCCESS('Successfully seeded database!'))
