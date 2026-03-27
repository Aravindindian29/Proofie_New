from django.db import models
from django.contrib.auth.models import User
from apps.versioning.models import CreativeAsset


class WorkflowTemplate(models.Model):
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.name


class WorkflowStage(models.Model):
    template = models.ForeignKey(WorkflowTemplate, on_delete=models.CASCADE, related_name='stages')
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    order = models.PositiveIntegerField()
    requires_approval = models.BooleanField(default=True)
    can_reject = models.BooleanField(default=True)
    can_request_changes = models.BooleanField(default=True)

    class Meta:
        ordering = ['order']
        unique_together = ('template', 'order')

    def __str__(self):
        return f"{self.template.name} - {self.name}"


class WorkflowStageApprover(models.Model):
    stage = models.ForeignKey(WorkflowStage, on_delete=models.CASCADE, related_name='approvers')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    is_required = models.BooleanField(default=True)

    class Meta:
        unique_together = ('stage', 'user')

    def __str__(self):
        return f"{self.user.username} - {self.stage.name}"


class ReviewCycle(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('rejected', 'Rejected'),
    ]

    asset = models.ForeignKey(CreativeAsset, on_delete=models.CASCADE, related_name='review_cycles')
    template = models.ForeignKey(WorkflowTemplate, on_delete=models.SET_NULL, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    current_stage = models.ForeignKey(WorkflowStage, on_delete=models.SET_NULL, null=True, blank=True)
    
    initiated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='initiated_reviews')
    initiated_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['-initiated_at']

    def __str__(self):
        return f"Review - {self.asset.name}"


class StageApproval(models.Model):
    APPROVAL_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('changes_requested', 'Changes Requested'),
    ]

    review_cycle = models.ForeignKey(ReviewCycle, on_delete=models.CASCADE, related_name='stage_approvals')
    stage = models.ForeignKey(WorkflowStage, on_delete=models.CASCADE)
    approver = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    
    status = models.CharField(max_length=20, choices=APPROVAL_STATUS_CHOICES, default='pending')
    
    approved_at = models.DateTimeField(null=True, blank=True)
    feedback = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at']
        unique_together = ('review_cycle', 'stage', 'approver')

    def __str__(self):
        return f"{self.approver.username} - {self.stage.name}"


class WorkflowTransition(models.Model):
    review_cycle = models.ForeignKey(ReviewCycle, on_delete=models.CASCADE, related_name='transitions')
    from_stage = models.ForeignKey(WorkflowStage, on_delete=models.SET_NULL, null=True, blank=True, related_name='transitions_from')
    to_stage = models.ForeignKey(WorkflowStage, on_delete=models.CASCADE, related_name='transitions_to')
    
    transitioned_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    transitioned_at = models.DateTimeField(auto_now_add=True)
    
    reason = models.TextField(blank=True)

    class Meta:
        ordering = ['-transitioned_at']

    def __str__(self):
        return f"Transition to {self.to_stage.name}"
