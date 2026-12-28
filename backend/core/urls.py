from django.urls import path
from . import views

urlpatterns = [
    path("auth/csrf/", views.csrf_token, name="api-csrf"),
    path("auth/login/", views.api_login, name="api-login"),
    path("auth/me/", views.api_current_user, name="api-current-user"),
    path("auth/logout/", views.api_logout, name="api-logout"),
    path("auth/password/", views.api_change_password, name="api-change-password"),
    path("auth/profile/", views.api_update_profile, name="api-update-profile"),
    path("state/", views.app_state, name="api-state"),
    path("state/import/", views.import_legacy_data, name="api-state-import"),
    path("state/<str:name>/", views.collection_endpoint, name="api-state-update"),
    path("public/catalog/", views.public_catalog, name="api-public-catalog"),
    path("public/applications/", views.submit_application, name="api-public-applications"),
    path("library/books/", views.library_books, name="api-library-books"),
    path("library/books/create/", views.create_library_book, name="api-library-book-create"),
    path("library/books/<str:book_id>/", views.library_book_detail, name="api-library-book-detail"),
    path("academic/modules/", views.module_directory, name="api-module-directory"),
]
