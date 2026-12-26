# 개발 모드
FROM node:20-alpine
WORKDIR /app
# 개발 네트워크(<프로젝트>-web-dev)는 외부 통신이 막혀 있어 여기서 npm install 을 하지 않는다.
# 패키지를 추가·갱신할 때는 임시 컨테이너로 설치한다 (/docker/CLAUDE.md 의 '개발 서버 패키지 설치').
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
