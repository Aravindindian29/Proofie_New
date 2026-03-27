from django.contrib import admin
from .models import Project, ProjectMember, CreativeAsset, FileVersion, VersionComment

admin.site.register(Project)
admin.site.register(ProjectMember)
admin.site.register(CreativeAsset)
admin.site.register(FileVersion)
admin.site.register(VersionComment)
