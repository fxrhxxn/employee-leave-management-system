from urllib.parse import urlsplit, urlunsplit
from rest_framework.pagination import PageNumberPagination


class RelativePageNumberPagination(PageNumberPagination):
    page_size = 20

    @staticmethod
    def relative(url):
        if url is None:
            return None
        parts = urlsplit(url)
        return urlunsplit(("", "", parts.path, parts.query, ""))

    def get_next_link(self):
        return self.relative(super().get_next_link())

    def get_previous_link(self):
        return self.relative(super().get_previous_link())
