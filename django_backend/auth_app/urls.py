from django.urls import path
from .views import register, login_view, get_history, save_message

urlpatterns = [
    path('register/', register, name='register'),
    path('login/', login_view, name='login'),
    path('history/<int:user_id>/', get_history, name='get_history'),
    path('save_message/', save_message, name='save_message'),
]
