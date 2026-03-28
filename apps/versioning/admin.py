from django.contrib import admin
from .models import Project, ProjectMember, CreativeAsset, FileVersion, VersionComment

class ProjectMemberInline(admin.TabularInline):
    model = ProjectMember
    extra = 0
    readonly_fields = ['user', 'role', 'added_at']

class ProjectAdmin(admin.ModelAdmin):
    exclude = ('description',)
    list_display = ['name', 'owner', 'member_count_display', 'created_at', 'is_active']
    inlines = [ProjectMemberInline]
    
    def member_count_display(self, obj):
        return obj.members.count()
    member_count_display.short_description = 'Member Count'

admin.site.register(Project, ProjectAdmin)
admin.site.register(ProjectMember)
admin.site.register(CreativeAsset)
admin.site.register(FileVersion)
admin.site.register(VersionComment)
