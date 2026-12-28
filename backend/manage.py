#!/usr/bin/env python
"""Django's manage.py file for the School Management System."""
import os
import sys

def main():
    """Set up Django environment and run management commands."""
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'schoolmanager.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Do you need to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)

if __name__ == '__main__':
    main()
