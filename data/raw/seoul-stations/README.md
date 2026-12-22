# 서울교통공사 노선별 지하철역 정보 (서울 열린데이터광장 OA-15442)

- 받은 날: 2026-12-22. https://data.seoul.go.kr/dataList/OA-15442/S/1/datasetView.do 의 표(Sheet) 799건에서 필요한 열만 저장했습니다.
- `FR_CODE` 가 안내판의 역번호(외부코드), `STATION_NM_ENG` 가 로마자(영문) 표기입니다. `STATION_CD` 는 내부 코드라 화면에 쓰지 않습니다.
- 바꾼 뒤에는 `npx tsx scripts/buildStationNames.ts` 와 `npm test`.
- 출처 표시: 서울특별시 열린데이터광장, 서울교통공사.
