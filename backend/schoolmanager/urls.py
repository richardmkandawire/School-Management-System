"""schoolmanager URL Configuration

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.1/topics/http/urls/
Examples:
Function views
    from my_app import views
    path('', views.home, name='home')
Class-based views
    from other_app.views import Home
    path('', Home.as_view(), name='home')
Including another URLconf
    path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path("admin/", admin.site.urls),
    # API endpoints will be added in core/urls.py
    path("api/", include("core.urls")),
]
