from django.contrib import admin
from .models import WorkflowTemplate, WorkflowStage, WorkflowStageApprover, ReviewCycle, StageApproval, WorkflowTransition

admin.site.register(WorkflowTemplate)
admin.site.register(WorkflowStage)
admin.site.register(WorkflowStageApprover)
admin.site.register(ReviewCycle)
admin.site.register(StageApproval)
admin.site.register(WorkflowTransition)
