from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import WorkflowTemplate, WorkflowStage, ReviewCycle, StageApproval, WorkflowTransition
from .serializers import (
    WorkflowTemplateSerializer, WorkflowStageSerializer, ReviewCycleSerializer,
    ReviewCycleCreateSerializer, StageApprovalSerializer
)


class WorkflowTemplateViewSet(viewsets.ModelViewSet):
    serializer_class = WorkflowTemplateSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return WorkflowTemplate.objects.filter(is_active=True)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class ReviewCycleViewSet(viewsets.ModelViewSet):
    serializer_class = ReviewCycleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return ReviewCycle.objects.filter(
            asset__project__owner=user
        ) | ReviewCycle.objects.filter(
            asset__project__members__user=user
        )

    def get_serializer_class(self):
        if self.action == 'create':
            return ReviewCycleCreateSerializer
        return ReviewCycleSerializer

    def perform_create(self, serializer):
        serializer.save(initiated_by=self.request.user, status='in_progress')
        review_cycle = serializer.instance
        
        if review_cycle.template:
            first_stage = review_cycle.template.stages.first()
            if first_stage:
                review_cycle.current_stage = first_stage
                review_cycle.save()
                
                for approver in first_stage.approvers.all():
                    StageApproval.objects.create(
                        review_cycle=review_cycle,
                        stage=first_stage,
                        approver=approver.user
                    )

    @action(detail=True, methods=['post'])
    def approve_stage(self, request, pk=None):
        review_cycle = self.get_object()
        feedback = request.data.get('feedback', '')

        stage_approval = get_object_or_404(
            StageApproval,
            review_cycle=review_cycle,
            stage=review_cycle.current_stage,
            approver=request.user
        )

        stage_approval.status = 'approved'
        stage_approval.approved_at = timezone.now()
        stage_approval.feedback = feedback
        stage_approval.save()

        all_approved = not StageApproval.objects.filter(
            review_cycle=review_cycle,
            stage=review_cycle.current_stage,
            status='pending'
        ).exists()

        if all_approved:
            next_stage = review_cycle.template.stages.filter(
                order__gt=review_cycle.current_stage.order
            ).first()

            if next_stage:
                WorkflowTransition.objects.create(
                    review_cycle=review_cycle,
                    from_stage=review_cycle.current_stage,
                    to_stage=next_stage,
                    transitioned_by=request.user
                )
                review_cycle.current_stage = next_stage
                review_cycle.save()

                for approver in next_stage.approvers.all():
                    StageApproval.objects.create(
                        review_cycle=review_cycle,
                        stage=next_stage,
                        approver=approver.user
                    )
            else:
                review_cycle.status = 'completed'
                review_cycle.completed_at = timezone.now()
                review_cycle.save()

        serializer = self.get_serializer(review_cycle)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def reject_stage(self, request, pk=None):
        review_cycle = self.get_object()
        feedback = request.data.get('feedback', '')

        stage_approval = get_object_or_404(
            StageApproval,
            review_cycle=review_cycle,
            stage=review_cycle.current_stage,
            approver=request.user
        )

        stage_approval.status = 'rejected'
        stage_approval.approved_at = timezone.now()
        stage_approval.feedback = feedback
        stage_approval.save()

        review_cycle.status = 'rejected'
        review_cycle.save()

        serializer = self.get_serializer(review_cycle)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def request_changes(self, request, pk=None):
        review_cycle = self.get_object()
        feedback = request.data.get('feedback', '')

        stage_approval = get_object_or_404(
            StageApproval,
            review_cycle=review_cycle,
            stage=review_cycle.current_stage,
            approver=request.user
        )

        stage_approval.status = 'changes_requested'
        stage_approval.approved_at = timezone.now()
        stage_approval.feedback = feedback
        stage_approval.save()

        serializer = self.get_serializer(review_cycle)
        return Response(serializer.data)
