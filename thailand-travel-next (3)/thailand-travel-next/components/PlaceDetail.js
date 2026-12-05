'use client';

import { useEffect, useRef, useState } from 'react';
import { api, safeUrl } from '../lib/api';

export default function PlaceDetail({
  place,
  onClose,
}) {
  const dialog = useRef(null);

  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function goToLogin() {
    window.location.href = '/login';
  }

  async function getLoggedInUser() {
    try {
      const result = await api('/auth/me');

      if (!result?.user) {
        goToLogin();
        return null;
      }

      return result.user;
    } catch {
      goToLogin();
      return null;
    }
  }

  async function favorite() {
    setSaving(true);
    setMessage('');

    const user = await getLoggedInUser();

    if (!user) {
      setSaving(false);
      return;
    }

    try {
      const result = await api(
        `/favorites/${place.id}`,
        'POST'
      );

      setMessage(
        result.message || 'บันทึกสถานที่โปรดแล้ว'
      );
    } catch (error) {
      if (error?.status === 401) {
        goToLogin();
        return;
      }

      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleReport(event) {
    event.preventDefault();

    const user = await getLoggedInUser();

    if (!user) return;

    setReportOpen(current => !current);
  }

  async function report(event) {
    event.preventDefault();

    setReporting(true);
    setMessage('');

    const user = await getLoggedInUser();

    if (!user) {
      setReporting(false);
      return;
    }

    const form = event.currentTarget;

    try {
      const result = await api('/reports', 'POST', {
        ...Object.fromEntries(new FormData(form)),
        placeId: place.id,
      });

      setMessage(
        result.message || 'ส่งรายงานเรียบร้อยแล้ว'
      );

      form.reset();
      setReportOpen(false);
    } catch (error) {
      if (error?.status === 401) {
        goToLogin();
        return;
      }

      setMessage(error.message);
    } finally {
      setReporting(false);
    }
  }

  const googleMapsUrl = safeUrl(
    place.googleMapsUrl
  );

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
    >
      <button
        type="button"
        className="close secondary"
        onClick={onClose}
        aria-label="ปิด"
      >
        ×
      </button>

      <p className="eyebrow">
        {place.province?.nameTh ?? 'ไม่ระบุจังหวัด'}
        {' · '}
        {place.category?.nameTh ?? 'ไม่ระบุหมวดหมู่'}
      </p>

      <h2>{place.nameTh}</h2>

      <p>{place.description}</p>
      <p>{place.highlights}</p>

      <dl>
        <dt>เปิดให้บริการ</dt>

        <dd>
          {place.openDays || 'ยังไม่ระบุ'}{' '}
          {place.openTime?.slice(11, 16) || '—'}
          {'–'}
          {place.closeTime?.slice(11, 16) || '—'}
        </dd>

        <dt>ค่าเข้า</dt>

        <dd>
          {place.entryFee ?? 0} บาท
          {place.ticketNote
            ? ` · ${place.ticketNote}`
            : ''}
        </dd>

        <dt>เวลาเที่ยวโดยประมาณ</dt>

        <dd>
          {place.visitDurationMinutes || '—'} นาที
        </dd>

        <dt>การเดินทาง</dt>

        <dd>
          {place.transportation || 'ยังไม่ระบุ'}
        </dd>

        <dt>สิ่งอำนวยความสะดวก</dt>

        <dd>
          {place.facilities || 'ยังไม่ระบุ'}
        </dd>

        <dt>ที่จอดรถ / การเข้าถึง</dt>

        <dd>
          {place.parkingInfo || 'ยังไม่ระบุ'}
          {' / '}
          {place.accessibility || 'ยังไม่ระบุ'}
        </dd>
      </dl>

      <div className="row">
        <button
          type="button"
          onClick={favorite}
          disabled={saving}
        >
          {saving
            ? 'กำลังตรวจสอบ…'
            : '♡ บันทึกเป็นสถานที่โปรด'}
        </button>

        {googleMapsUrl && (
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noreferrer"
          >
            Google Maps ↗
          </a>
        )}
      </div>

      {message && (
        <p role="status">{message}</p>
      )}

      <details open={reportOpen}>
        <summary onClick={toggleReport}>
          แจ้งข้อมูลไม่ถูกต้อง (ต้องเข้าสู่ระบบ)
        </summary>

        <form onSubmit={report}>
          <label>
            ประเภท

            <select name="reportType">
              <option value="hours">
                เวลาเปิดปิด
              </option>

              <option value="closure">
                สถานะปิด
              </option>

              <option value="location">
                ตำแหน่ง
              </option>

              <option value="price">
                ราคา
              </option>

              <option value="duplicate">
                ข้อมูลซ้ำ
              </option>

              <option value="other">
                อื่น ๆ
              </option>
            </select>
          </label>

          <label>
            รายละเอียด

            <textarea
              name="message"
              required
              maxLength={2000}
            />
          </label>

          <button disabled={reporting}>
            {reporting
              ? 'กำลังส่ง…'
              : 'ส่งรายงาน'}
          </button>
        </form>
      </details>
    </dialog>
  );
}