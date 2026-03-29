from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.shortcuts import get_object_or_404
from django.db.models import Q
from django.http import HttpResponse, JsonResponse
from django.conf import settings
from django.contrib.auth.models import User
import os
from .models import Project, ProjectMember, CreativeAsset, FileVersion, VersionComment
from .serializers import (
    ProjectSerializer, ProjectMemberSerializer, CreativeAssetSerializer,
    FileVersionSerializer, FileVersionUploadSerializer, VersionCommentSerializer
)


class ProjectViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = (JSONParser, MultiPartParser, FormParser)

    def get_queryset(self):
        user = self.request.user
        return Project.objects.filter(
            Q(owner=user) | Q(members__user=user)
        ).distinct().prefetch_related('members')

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def create(self, request, *args, **kwargs):
        try:
            serializer = self.get_serializer(data=request.data)
            if not serializer.is_valid():
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
            self.perform_create(serializer)
            
            # Handle reviewers - create ProjectMember entries
            reviewers = request.data.get('reviewers', [])
            project = serializer.instance
            for user_id in reviewers:
                try:
                    user = User.objects.get(id=user_id)
                    ProjectMember.objects.get_or_create(
                        project=project,
                        user=user,
                        defaults={'role': 'reviewer'}
                    )
                except User.DoesNotExist:
                    pass  # Skip if user doesn't exist
            
            # Refresh serializer to include updated member data
            serializer = self.get_serializer(project)
            
            headers = self.get_success_headers(serializer.data)
            return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
        except Exception as e:
            return Response(
                {'detail': f'Failed to create project: {str(e)}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['post'])
    def add_member(self, request, pk=None):
        project = self.get_object()
        username = request.data.get('username')
        role = request.data.get('role', 'viewer')

        if project.owner != request.user:
            return Response(
                {'detail': 'Only project owner can add members.'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            return Response(
                {'detail': f'User with username "{username}" not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        member, created = ProjectMember.objects.get_or_create(
            project=project,
            user=user,
            defaults={'role': role}
        )

        serializer = ProjectMemberSerializer(member)
        status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(serializer.data, status=status_code)

    @action(detail=False, methods=['get'])
    def list_users(self, request):
        users = User.objects.all().order_by('username')
        user_list = []
        for user in users:
            user_list.append({
                'username': user.username,
                'full_name': f"{user.first_name} {user.last_name}".strip() or user.username,
                'email': user.email
            })
        return Response({'users': user_list})

    @action(detail=True, methods=['get'])
    def assets(self, request, pk=None):
        """Get all assets for this project"""
        project = self.get_object()
        assets = project.assets.all()
        serializer = CreativeAssetSerializer(assets, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def check_username(self, request):
        username = request.GET.get('username', '').strip()
        
        if not username:
            return Response(
                {'exists': False, 'message': 'Username is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        exists = User.objects.filter(username=username).exists()
        
        if exists:
            user = User.objects.get(username=username)
            return Response({
                'exists': True,
                'message': f'User "{username}" found',
                'user_info': {
                    'username': user.username,
                    'email': user.email,
                    'first_name': user.first_name,
                    'last_name': user.last_name
                }
            })
        else:
            return Response({
                'exists': False,
                'message': 'Username not found'
            })

    @action(detail=True, methods=['delete'])
    def remove_member(self, request, pk=None):
        project = self.get_object()
        user_id = request.data.get('user_id')

        if project.owner != request.user:
            return Response(
                {'detail': 'Only project owner can remove members.'},
                status=status.HTTP_403_FORBIDDEN
            )

        member = get_object_or_404(ProjectMember, project=project, user_id=user_id)
        member.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CreativeAssetViewSet(viewsets.ModelViewSet):
    serializer_class = CreativeAssetSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = (JSONParser, MultiPartParser, FormParser)

    def get_queryset(self):
        user = self.request.user
        project_id = self.request.query_params.get('project_id')
        
        if project_id:
            return CreativeAsset.objects.filter(
                project_id=project_id,
                project__members__user=user
            ) | CreativeAsset.objects.filter(
                project_id=project_id,
                project__owner=user
            )
        
        return CreativeAsset.objects.filter(
            Q(project__owner=user) | Q(project__members__user=user)
        ).distinct()

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def create(self, request, *args, **kwargs):
        try:
            print(f"CreativeAsset create request data: {request.data}")
            print(f"Request content type: {request.content_type}")
            serializer = self.get_serializer(data=request.data)
            if not serializer.is_valid():
                print(f"CreativeAsset serializer errors: {serializer.errors}")
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
            self.perform_create(serializer)
            headers = self.get_success_headers(serializer.data)
            return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
        except Exception as e:
            print(f"CreativeAsset creation error: {str(e)}")
            import traceback
            traceback.print_exc()
            return Response(
                {'detail': f'Failed to create asset: {str(e)}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['post'])
    def create_share_token(self, request, pk=None):
        """Create a share token for this asset"""
        asset = self.get_object()
        
        # Check if user has permission to create share token
        if not self._can_manage_asset(request.user, asset):
            return Response(
                {'detail': 'You do not have permission to create share tokens for this asset'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get token parameters
        expires_in_hours = request.data.get('expires_in_hours', 24)
        max_uses = request.data.get('max_uses', None)
        can_download = request.data.get('can_download', True)
        can_view = request.data.get('can_view', True)
        can_comment = request.data.get('can_comment', False)
        allowed_domains = request.data.get('allowed_domains', '')
        password = request.data.get('password', '')
        
        # Create token
        token = asset.generate_share_token(
            request.user,
            expires_in_hours=expires_in_hours,
            max_uses=max_uses,
            can_download=can_download,
            can_view=can_view,
            can_comment=can_comment,
            allowed_domains=allowed_domains,
            password=password if password else None
        )
        
        # Set password if provided
        if password:
            token.set_password(password)
            token.save()
        
        # Return token data
        from .token_serializers import AssetShareTokenSerializer
        serializer = AssetShareTokenSerializer(token, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def create_access_token(self, request, pk=None):
        """Create a short-lived access token for this asset"""
        asset = self.get_object()
        
        # Check if user has permission to access this asset
        if not self._can_access_asset(request.user, asset):
            return Response(
                {'detail': 'You do not have permission to access this asset'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        purpose = request.data.get('purpose', 'view')
        expires_in_minutes = request.data.get('expires_in_minutes', 15)
        
        # Create access token
        token = asset.generate_access_token(
            request.user,
            purpose=purpose,
            expires_in_minutes=expires_in_minutes
        )
        
        # Return token data
        from .token_serializers import AssetAccessTokenSerializer
        serializer = AssetAccessTokenSerializer(token)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def _can_manage_asset(self, user, asset):
        """Check if user can manage the asset"""
        if asset.created_by == user:
            return True
        if asset.project.owner == user:
            return True
        if asset.project.members.filter(user=user, role='admin').exists():
            return True
        return False
    
    def _can_access_asset(self, user, asset):
        """Check if user can access the asset"""
        if asset.created_by == user:
            return True
        if asset.project.owner == user:
            return True
        if asset.project.members.filter(user=user).exists():
            return True
        return False

    @action(detail=True, methods=['get'])
    def thumbnail(self, request, pk=None):
        """Generate thumbnail for the current version of the asset"""
        asset = self.get_object()
        current_version = asset.versions.filter(is_current=True).first()
        
        if not current_version or not current_version.file:
            return Response({'error': 'No file available'}, status=status.HTTP_404_NOT_FOUND)
        
        file_path = current_version.file.path
        
        if not os.path.exists(file_path):
            return Response({'error': 'File not found'}, status=status.HTTP_404_NOT_FOUND)
        
        try:
            if asset.file_type == 'image':
                # Return the image directly as thumbnail
                with open(file_path, 'rb') as f:
                    return HttpResponse(f.read(), content_type='image/jpeg')
            
            elif asset.file_type == 'pdf':
                # Generate PDF thumbnail using a simpler approach
                try:
                    # For now, create a more detailed PDF preview thumbnail
                    # This shows a mini document representation
                    svg_content = f'''
                    <svg width="48" height="48" xmlns="http://www.w3.org/2000/svg">
                        <rect width="48" height="48" fill="#ffffff" stroke="#cccccc" stroke-width="1" rx="2"/>
                        <rect width="40" height="40" x="4" y="4" fill="#f8f8f8" rx="1"/>
                        <!-- Document lines -->
                        <rect x="8" y="8" width="24" height="2" fill="#333" rx="1"/>
                        <rect x="8" y="12" width="20" height="2" fill="#666" rx="1"/>
                        <rect x="8" y="16" width="28" height="2" fill="#666" rx="1"/>
                        <rect x="8" y="20" width="16" height="2" fill="#666" rx="1"/>
                        <rect x="8" y="24" width="24" height="2" fill="#666" rx="1"/>
                        <rect x="8" y="28" width="20" height="2" fill="#666" rx="1"/>
                        <rect x="8" y="32" width="26" height="2" fill="#666" rx="1"/>
                        <rect x="8" y="36" width="18" height="2" fill="#666" rx="1"/>
                        <!-- PDF indicator -->
                        <rect x="32" y="32" width="12" height="12" fill="#ff4444" rx="2"/>
                        <text x="38" y="40" font-family="Arial" font-size="6" font-weight="bold" 
                              text-anchor="middle" fill="white">PDF</text>
                    </svg>
                    '''
                    return HttpResponse(svg_content, content_type='image/svg+xml')
                        
                except Exception as e:
                    # Fallback on any error
                    svg_content = '''
                    <svg width="48" height="48" xmlns="http://www.w3.org/2000/svg">
                        <rect width="48" height="48" fill="#ff4444" rx="4"/>
                        <text x="24" y="28" font-family="Arial" font-size="8" font-weight="bold" 
                              text-anchor="middle" fill="white">PDF</text>
                    </svg>
                    '''
                    return HttpResponse(svg_content, content_type='image/svg+xml')
            
            elif asset.file_type == 'video':
                # For videos, create a simple placeholder
                svg_content = '''
                <svg width="48" height="48" xmlns="http://www.w3.org/2000/svg">
                    <rect width="48" height="48" fill="#00a8ff" rx="4"/>
                    <text x="24" y="28" font-family="Arial" font-size="6" font-weight="bold" 
                          text-anchor="middle" fill="white">VIDEO</text>
                </svg>
                '''
                return HttpResponse(svg_content, content_type='image/svg+xml')
            
            else:
                # Default placeholder for other file types
                svg_content = '''
                <svg width="48" height="48" xmlns="http://www.w3.org/2000/svg">
                    <rect width="48" height="48" fill="#666666" rx="4"/>
                    <text x="24" y="28" font-family="Arial" font-size="6" font-weight="bold" 
                          text-anchor="middle" fill="white">FILE</text>
                </svg>
                '''
                return HttpResponse(svg_content, content_type='image/svg+xml')
                
        except Exception as e:
            return Response({'error': f'Error generating thumbnail: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['post'])
    def upload_version(self, request, pk=None):
        asset = self.get_object()
        serializer = FileVersionUploadSerializer(data=request.data)

        if serializer.is_valid():
            FileVersion.objects.filter(asset=asset).update(is_current=False)
            
            version_number = asset.versions.count() + 1
            version = FileVersion.objects.create(
                asset=asset,
                version_number=version_number,
                file=serializer.validated_data['file'],
                uploaded_by=request.user,
                change_notes=serializer.validated_data.get('change_notes', ''),
                is_current=True
            )
            
            # Update the asset's file_size if not set
            if version.file and hasattr(version.file, 'size'):
                version.file_size = version.file.size
                version.save()
            
            return Response(FileVersionSerializer(version).data, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['get'])
    def versions(self, request, pk=None):
        asset = self.get_object()
        versions = asset.versions.all()
        serializer = FileVersionSerializer(versions, many=True, context={'request': request})
        return Response(serializer.data)


class FileVersionViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = FileVersionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return FileVersion.objects.filter(
            Q(asset__project__owner=user) | Q(asset__project__members__user=user)
        ).distinct()

    @action(detail=True, methods=['post'])
    def add_comment(self, request, pk=None):
        version = self.get_object()
        content = request.data.get('content')

        if not content:
            return Response(
                {'detail': 'Content is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        comment = VersionComment.objects.create(
            version=version,
            author=request.user,
            content=content
        )

        serializer = VersionCommentSerializer(comment)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'])
    def comments(self, request, pk=None):
        version = self.get_object()
        comments = version.comments.all()
        serializer = VersionCommentSerializer(comments, many=True)
        return Response(serializer.data)
