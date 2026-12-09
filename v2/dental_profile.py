"""One professional, two clinic contexts; the existing biography remains the source."""
from copy import deepcopy

DENTAL_ANDRE_ROUTES = {
    "es": "/dental/especialistas/andre-apel/",
    "en": "/en/dental/specialists/andre-apel/",
    "de": "/de/dental/spezialisten/andre-apel/",
}

def add_dental_andre(master, plan=None):
    if "d-andre" not in master:
        master["d-andre"] = deepcopy(master["o-andre"])
        master["d-andre"]["route"] = dict(DENTAL_ANDRE_ROUTES)
    if plan is not None and "d-andre" not in plan["pages"]:
        plan["pages"]["d-andre"] = deepcopy(plan["pages"]["o-andre"])
