export async function api(path, method = 'GET', body) {
  const response = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    cache: 'no-store',

    ...(method !== 'GET'
      ? {
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body || {}),
        }
      : {}),
  });

  let data;

  try {
    data = await response.json();
  } catch {
    const error = new Error(
      'เซิร์ฟเวอร์ไม่ตอบกลับ กรุณาลองใหม่'
    );

    error.status = response.status;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(
      data.message || 'ไม่สามารถดำเนินการได้'
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

export async function logout(destination = '/login') {
  await api('/auth/logout', 'POST');
  window.location.assign(destination);
}

export function safeUrl(value) {
  try {
    const url = new URL(value);

    return ['https:', 'http:'].includes(url.protocol)
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}