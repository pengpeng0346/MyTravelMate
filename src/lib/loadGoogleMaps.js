let googleMapsPromise = null;

export const loadGoogleMaps = () => {
	// ✅ 이미 로드된 경우 즉시 반환
	if (window.google && window.google.maps) {
		return Promise.resolve(window.google);
	}

	// ✅ 로딩 중인 Promise 재사용 (중복 로드 방지 핵심)
	if (googleMapsPromise) {
		return googleMapsPromise;
	}

	googleMapsPromise = new Promise((resolve, reject) => {
		const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

		if (!apiKey) {
			reject(new Error("Google Maps API Key is missing"));
			return;
		}

		// ✅ 이미 script 태그가 DOM에 존재하는 경우 (뒤로 갔다 다시 올 때 중요)
		const existingScript = document.querySelector(
			'script[src*="maps.googleapis.com/maps/api/js"]'
		);

		if (existingScript) {
			// script는 있지만 아직 google이 준비 안 된 경우 대기
			const checkInterval = setInterval(() => {
				if (window.google && window.google.maps) {
					clearInterval(checkInterval);
					resolve(window.google);
				}
			}, 50);

			// 5초 이상 안 뜨면 실패 처리
			setTimeout(() => {
				clearInterval(checkInterval);
				reject(new Error("Google Maps load timeout"));
			}, 5000);

			return;
		}

		// ✅ 최초 로드 시에만 script 삽입
		const script = document.createElement('script');
		script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
		script.async = true;
		script.defer = true;

		script.onload = () => {
			if (window.google && window.google.maps) {
				resolve(window.google);
			} else {
				reject(new Error("Google Maps loaded but window.google is undefined"));
			}
		};

		script.onerror = () => {
			googleMapsPromise = null; // ❗ 실패 시 초기화 (재시도 가능하게)
			reject(new Error("Failed to load Google Maps script"));
		};

		document.head.appendChild(script);
	});

	return googleMapsPromise;
};