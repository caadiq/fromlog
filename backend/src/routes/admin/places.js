import config from '../../config/index.js';
import { badRequest, serverError } from '../../utils/error.js';

const KAKAO_REST_KEY = process.env.KAKAO_REST_KEY;
const GOOGLE_API_KEY = config.google.apiKey;
const GOOGLE_TEXT_SEARCH_URL = 'https://places.googleapis.com/v1/places:searchText';
// 요청 필드에 따라 요금 등급이 올라가므로 화면에 쓰는 것만 받는다
const GOOGLE_FIELD_MASK =
  'places.id,places.displayName,places.formattedAddress,places.location,places.types';

/**
 * 장소 검색 관리자 라우트
 * - 국내: 카카오맵 API
 * - 해외: 구글 Places API (New)
 */
export default async function placesRoutes(fastify) {
  /**
   * GET /api/admin/kakao/places
   * 카카오맵 장소 검색 (국내)
   */
  fastify.get('/kakao/places', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { query } = request.query;

    if (!query || !query.trim()) {
      return badRequest(reply, '검색어를 입력해주세요.');
    }

    if (!KAKAO_REST_KEY) {
      return serverError(reply, '카카오 API 키가 설정되지 않았습니다.');
    }

    try {
      const response = await fetch(
        `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(query)}&size=15`,
        {
          headers: {
            Authorization: `KakaoAK ${KAKAO_REST_KEY}`,
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        fastify.log.error(`카카오 API 오류: ${response.status} ${errorText}`);
        return serverError(reply, '카카오 API 호출 실패');
      }

      const data = await response.json();
      return data;
    } catch (err) {
      fastify.log.error(`카카오 장소 검색 오류: ${err.message}`);
      return serverError(reply, err.message);
    }
  });

  /**
   * GET /api/admin/google/places
   * 구글 Places API (New) 장소 검색 (해외)
   */
  fastify.get('/google/places', {
    preHandler: [fastify.authenticate],
  }, async (request, reply) => {
    const { query } = request.query;

    if (!query || !query.trim()) {
      return badRequest(reply, '검색어를 입력해주세요.');
    }

    if (!GOOGLE_API_KEY) {
      return serverError(reply, 'Google API 키가 설정되지 않았습니다.');
    }

    try {
      const response = await fetch(GOOGLE_TEXT_SEARCH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_API_KEY,
          'X-Goog-FieldMask': GOOGLE_FIELD_MASK,
        },
        body: JSON.stringify({ textQuery: query.trim() }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        fastify.log.error(`Google Places API 오류: ${response.status} ${errorText}`);
        return serverError(reply, 'Google API 호출 실패');
      }

      // 결과가 없으면 places 필드 자체가 빠진다
      const { places = [] } = await response.json();

      // 관리자 화면이 쓰는 기존 응답 형식 유지
      return {
        results: places.map((place) => ({
          place_id: place.id,
          name: place.displayName?.text || '',
          formatted_address: place.formattedAddress || '',
          geometry: {
            location: { lat: place.location?.latitude, lng: place.location?.longitude },
          },
          types: place.types || [],
        })),
      };
    } catch (err) {
      fastify.log.error(`구글 장소 검색 오류: ${err.message}`);
      return serverError(reply, err.message);
    }
  });
}
