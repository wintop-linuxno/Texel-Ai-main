from django.contrib.auth import authenticate, login
from django.contrib.auth.models import User
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from .serializers import RegisterSerializer, LoginSerializer
from .models import Message

@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        return Response({
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "message": "User registered successfully"
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    serializer = LoginSerializer(data=request.data)
    if serializer.is_valid():
        username = serializer.validated_data['username']
        password = serializer.validated_data['password']
        user = authenticate(username=username, password=password)
        
        if user is not None:
            return Response({
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "message": "Login successful"
            })
        else:
            return Response({"error": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_history(request, user_id):
    try:
        messages = Message.objects.filter(user_id=user_id).order_by('created_at')
        data = [{"question": m.question, "answer": m.answer, "created_at": m.created_at} for m in messages]
        return Response({"history": data})
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([AllowAny])
def save_message(request):
    try:
        user_id = request.data.get('user_id')
        question = request.data.get('question')
        answer = request.data.get('answer')
        
        if not all([user_id, question, answer]):
            return Response({"error": "Missing fields"}, status=status.HTTP_400_BAD_REQUEST)
            
        user = User.objects.get(id=user_id)
        message = Message.objects.create(user=user, question=question, answer=answer)
        return Response({"message": "Saved successfully", "id": message.id})
    except User.DoesNotExist:
        return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
