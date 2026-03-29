from rest_framework import serializers
from .models import Project, ProjectMember, CreativeAsset, FileVersion, VersionComment
from django.contrib.auth.models import User


class UserBasicSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']


class ProjectMemberSerializer(serializers.ModelSerializer):
    user = UserBasicSerializer(read_only=True)
    user_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = ProjectMember
        fields = ['id', 'user', 'user_id', 'role', 'added_at']


class ProjectSerializer(serializers.ModelSerializer):
    owner = UserBasicSerializer(read_only=True)
    members = ProjectMemberSerializer(many=True, read_only=True)
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = ['id', 'name', 'description', 'owner', 'members', 'member_count', 'created_at', 'updated_at', 'is_active']

    def get_member_count(self, obj):
        return obj.members.count()
    
    def validate_name(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Project name is required.")
        if len(value.strip()) < 2:
            raise serializers.ValidationError("Project name must be at least 2 characters long.")
        return value.strip()
    
    def validate_description(self, value):
        if value and len(value) > 1000:
            raise serializers.ValidationError("Description must be less than 1000 characters.")
        return value


class FileVersionSerializer(serializers.ModelSerializer):
    uploaded_by = UserBasicSerializer(read_only=True)
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = FileVersion
        fields = ['id', 'version_number', 'file', 'file_url', 'file_size', 'uploaded_by', 'uploaded_at', 'change_notes', 'is_current', 'thumbnail']

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file and request:
            # Use the chrome-fixed media URL pattern for better Chrome compatibility
            file_path = obj.file.name  # Gets relative path like 'assets/2026/.../filename.pdf'
            return request.build_absolute_uri(f'/api/versioning/media/{file_path}')
        return None


class VersionCommentSerializer(serializers.ModelSerializer):
    author = UserBasicSerializer(read_only=True)

    class Meta:
        model = VersionComment
        fields = ['id', 'author', 'content', 'created_at', 'updated_at']


class CreativeAssetSerializer(serializers.ModelSerializer):
    created_by = UserBasicSerializer(read_only=True)
    versions = FileVersionSerializer(many=True, read_only=True)
    current_version = serializers.SerializerMethodField()
    version_count = serializers.SerializerMethodField()

    class Meta:
        model = CreativeAsset
        fields = ['id', 'name', 'description', 'file_type', 'project', 'created_by', 'created_at', 'updated_at', 'is_archived', 'versions', 'current_version', 'version_count']

    def get_current_version(self, obj):
        current = obj.versions.filter(is_current=True).first()
        return FileVersionSerializer(current, context=self.context).data if current else None

    def get_version_count(self, obj):
        return obj.versions.count()


class FileVersionUploadSerializer(serializers.ModelSerializer):
    class Meta:
        model = FileVersion
        fields = ['file', 'change_notes']
