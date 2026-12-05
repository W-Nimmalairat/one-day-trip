'use client';

import { useEffect, useState } from 'react';
import { api, logout } from '../lib/api';

const tabs = {
  summary: 'ภาพรวม',
  places: 'สถานที่',
  trips: 'แพลนเที่ยว',
  reports: 'รายงานจากสมาชิก',
  validation: 'ตรวจข้อมูล',
  provinces: 'จังหวัด',
  categories: 'หมวดหมู่',
};

const fields = {
  places: [
    ['name_th', 'ชื่อสถานที่', 'text', true],
    ['name_en', 'ชื่ออังกฤษ'],
    ['province_id', 'จังหวัด', 'province', true],
    ['category_id', 'หมวดหมู่', 'category', true],
    ['description', 'คำอธิบาย', 'textarea'],
    ['highlights', 'จุดเด่น', 'textarea'],
    ['open_days', 'วันเปิด'],
    ['open_time', 'เวลาเปิด', 'time'],
    ['close_time', 'เวลาปิด', 'time'],
    ['entry_fee', 'ค่าเข้าเริ่มต้น', 'number'],
    ['ticket_note', 'รายละเอียดค่าเข้า', 'textarea'],
    ['visit_duration_minutes', 'เวลาเที่ยว (นาที)', 'number'],
    ['latitude', 'ละติจูด', 'number', true],
    ['longitude', 'ลองจิจูด', 'number', true],
    ['google_maps_url', 'Google Maps URL', 'url'],
    ['transportation', 'การเดินทาง', 'textarea'],
    ['accessibility', 'การเข้าถึง', 'textarea'],
    ['parking_info', 'ที่จอดรถ'],
    ['facilities', 'สิ่งอำนวยความสะดวก (คั่นด้วย ,)'],
    ['best_visit_time', 'ช่วงเวลาแนะนำ'],
    ['status', 'สถานะเปิด', 'status'],
    ['publish_status', 'เผยแพร่', 'publish'],
  ],

  provinces: [
    ['name_th', 'ชื่อจังหวัด', 'text', true],
    ['name_en', 'ชื่ออังกฤษ', 'text', true],
    ['slug', 'Slug', 'text', true],
    ['region', 'ภูมิภาค', 'text', true],
    ['hero_image', 'ภาพ URL', 'url'],
    ['description', 'รายละเอียด', 'textarea'],
  ],

  categories: [
    ['name_th', 'ชื่อหมวดหมู่', 'text', true],
    ['name_en', 'ชื่ออังกฤษ', 'text', true],
    ['icon', 'ไอคอน'],
    ['color', 'สี', 'color'],
  ],

  trips: [
    ['title', 'ชื่อแพลน', 'text', true],
    ['province_id', 'จังหวัด', 'province', true],
    ['description', 'รายละเอียด', 'textarea'],
    ['theme', 'ธีม'],
    ['time_window', 'ช่วงเวลา', 'window'],
    ['start_time', 'เวลาเริ่ม', 'time'],
    ['estimated_minutes', 'ระยะเวลา (นาที)', 'number'],
    ['estimated_budget', 'งบประมาณ', 'number'],
    ['travel_mode', 'การเดินทาง', 'travel'],
    ['publish_status', 'เผยแพร่', 'publish'],
  ],
};

const camel = key =>
  key.replace(/_([a-z])/g, (_, character) => character.toUpperCase());

function formValue(row, key) {
  let value = row?.[camel(key)];

  if (
    ['open_time', 'close_time', 'start_time'].includes(key) &&
    value
  ) {
    value = value.slice(11, 16);
  }

  if (key === 'facilities' && value) {
    try {
      const facilities = JSON.parse(value);

      if (Array.isArray(facilities)) {
        value = facilities.join(', ');
      }
    } catch {
      // ใช้ค่าเดิมหากข้อมูลไม่ใช่ JSON
    }
  }

  const defaultValues = {
    entry_fee: 0,
    visit_duration_minutes: 60,
    color: '#177966',
    estimated_minutes: 480,
    estimated_budget: 0,
    start_time: '08:00',
  };

  return value ?? defaultValues[key] ?? '';
}

export default function AdminDashboard({ user }) {
  const [tab, setTab] = useState('summary');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  const [provinces, setProvinces] = useState([]);
  const [categories, setCategories] = useState([]);
  const [allPlaces, setAllPlaces] = useState([]);

  useEffect(() => {
    let active = true;

    Promise.all([
      api('/provinces'),
      api('/categories'),
      api('/admin/places'),
    ])
      .then(([provinceRows, categoryRows, placeRows]) => {
        if (!active) return;

        setProvinces(
          Array.isArray(provinceRows) ? provinceRows : []
        );

        setCategories(
          Array.isArray(categoryRows) ? categoryRows : []
        );

        setAllPlaces(
          Array.isArray(placeRows) ? placeRows : []
        );
      })
      .catch(currentError => {
        if (active) {
          setError(currentError.message);
        }
      });

    return () => {
      active = false;
    };
  }, [reload]);

  useEffect(() => {
    let active = true;

    setData(null);
    setError('');
    setEditing(null);

    const publicTabs = ['provinces', 'categories'];
    const prefix = publicTabs.includes(tab) ? '' : '/admin';

    api(`${prefix}/${tab}`)
      .then(result => {
        if (active) {
          setData(result);
        }
      })
      .catch(currentError => {
        if (active) {
          setError(currentError.message);
        }
      });

    return () => {
      active = false;
    };
  }, [tab, reload]);

  async function remove(id) {
    const confirmed = window.confirm(
      'ยืนยันการลบรายการนี้? การลบไม่สามารถย้อนกลับได้'
    );

    if (!confirmed) return;

    try {
      setError('');
      await api(`/admin/${tab}/${id}`, 'DELETE');

      setNotice('ลบข้อมูลเรียบร้อยแล้ว');
      setReload(current => current + 1);
    } catch (currentError) {
      setError(currentError.message);
    }
  }

  async function save(event) {
    event.preventDefault();

    setBusy(true);
    setError('');
    setNotice('');

    const body = Object.fromEntries(
      new FormData(event.currentTarget)
    );

    if (tab === 'trips') {
      body.stops = String(body.place_ids || '')
        .split(',')
        .map(value => value.trim())
        .filter(Boolean)
        .map(id => ({
          place_id: id,
          stay_minutes: 60,
        }));

      delete body.place_ids;
    }

    try {
      const endpoint = editing?.id
        ? `/admin/${tab}/${editing.id}`
        : `/admin/${tab}`;

      const method = editing?.id ? 'PATCH' : 'POST';

      await api(endpoint, method, body);

      setNotice('บันทึกข้อมูลเรียบร้อยแล้ว');
      setEditing(null);
      setReload(current => current + 1);
    } catch (currentError) {
      setError(currentError.message);
    } finally {
      setBusy(false);
    }
  }

  async function review(event, id) {
    event.preventDefault();

    try {
      setError('');
      setNotice('');

      const body = Object.fromEntries(
        new FormData(event.currentTarget)
      );

      await api(
        `/admin/reports/${id}`,
        'PATCH',
        body
      );

      setNotice('บันทึกผลตรวจเรียบร้อยแล้ว');
      setReload(current => current + 1);
    } catch (currentError) {
      setError(currentError.message);
    }
  }

  async function addImage(event) {
    event.preventDefault();

    if (!editing?.id) return;

    const body = Object.fromEntries(
      new FormData(event.currentTarget)
    );

    body.is_cover = body.is_cover === 'on';

    try {
      setError('');

      await api(
        `/admin/places/${editing.id}/images`,
        'POST',
        body
      );

      const updatedPlace = await api(
        `/admin/places/${editing.id}`
      );

      setEditing(updatedPlace);
      setNotice('เพิ่มรูปภาพเรียบร้อยแล้ว');

      event.currentTarget.reset();
    } catch (currentError) {
      setError(currentError.message);
    }
  }

  async function removeImage(id) {
    const confirmed = window.confirm('ยืนยันการลบรูปนี้?');

    if (!confirmed || !editing?.id) return;

    try {
      setError('');

      await api(`/admin/images/${id}`, 'DELETE');

      const updatedPlace = await api(
        `/admin/places/${editing.id}`
      );

      setEditing(updatedPlace);
      setNotice('ลบรูปภาพเรียบร้อยแล้ว');
    } catch (currentError) {
      setError(currentError.message);
    }
  }

  function options(type) {
    const optionGroups = {
      province: provinces.map(province => [
        province.id,
        province.nameTh,
      ]),

      category: categories.map(category => [
        category.id,
        category.nameTh,
      ]),

      status: [
        ['open', 'เปิด'],
        ['closed', 'ปิด'],
        ['temporarily_closed', 'ปิดชั่วคราว'],
      ],

      publish: [
        ['draft', 'ฉบับร่าง'],
        ['published', 'เผยแพร่'],
      ],

      window: [
        ['full_day', 'เต็มวัน'],
        ['morning', 'เช้า'],
        ['afternoon', 'บ่าย'],
      ],

      travel: [
        ['driving', 'รถยนต์'],
        ['walking', 'เดิน'],
        ['transit', 'ขนส่งสาธารณะ'],
        ['mixed', 'ผสม'],
      ],
    };

    return optionGroups[type];
  }

  function changeTab(key) {
    if (key === tab) return;

    setTab(key);
    setData(null);
    setEditing(null);
    setError('');
    setNotice('');
  }

  const currentFields = fields[tab] ?? [];

  return (
    <>
      <section className="hero compact">
        <div>
          <p className="eyebrow">ADMIN WORKSPACE</p>
          <h1>ดูแลทุกจุดหมาย</h1>
          <p>
            {user?.name ?? 'ผู้ดูแลระบบ'} ·{' '}
            {user?.email ?? 'ไม่พบอีเมล'}
          </p>
        </div>

        <button
          type="button"
          className="secondary"
          onClick={() =>
            logout('/admin/login').catch(currentError =>
              setError(currentError.message)
            )
          }
        >
          ออกจากระบบ
        </button>
      </section>

      <div className="admin-layout">
        <nav
          className="sidebar"
          aria-label="เมนูผู้ดูแล"
        >
          {Object.entries(tabs).map(([key, title]) => (
            <button
              type="button"
              key={key}
              className={tab === key ? '' : 'secondary'}
              onClick={() => changeTab(key)}
            >
              {title}
            </button>
          ))}
        </nav>

        <section className="admin-content">
          <div className="section-heading">
            <h2>{tabs[tab]}</h2>

            {currentFields.length > 0 && !editing && (
              <button
                type="button"
                onClick={() => setEditing({})}
              >
                + เพิ่มข้อมูล
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}

          {notice && (
            <p role="status" className="success">
              {notice}
            </p>
          )}

          {editing && currentFields.length > 0 && (
            <div className="card">
              <h3>
                {editing.id
                  ? 'แก้ไขข้อมูล'
                  : 'เพิ่มข้อมูลใหม่'}
              </h3>

              <form
                onSubmit={save}
                key={`${tab}-${editing.id || 'new'}`}
              >
                <div className="form-grid">
                  {currentFields.map(
                    ([
                      key,
                      label,
                      type = 'text',
                      required = false,
                    ]) => {
                      const selectOptions = options(type);
                      const value = formValue(editing, key);

                      return (
                        <label key={key}>
                          {label}
                          {required ? ' *' : ''}

                          {selectOptions ? (
                            <select
                              name={key}
                              required={required}
                              defaultValue={
                                value ||
                                selectOptions[0]?.[0] ||
                                ''
                              }
                            >
                              {selectOptions.map(
                                ([optionValue, optionText]) => (
                                  <option
                                    key={optionValue}
                                    value={optionValue}
                                  >
                                    {optionText}
                                  </option>
                                )
                              )}
                            </select>
                          ) : type === 'textarea' ? (
                            <textarea
                              name={key}
                              required={required}
                              defaultValue={value}
                            />
                          ) : (
                            <input
                              name={key}
                              type={type}
                              required={required}
                              step={
                                type === 'number'
                                  ? 'any'
                                  : undefined
                              }
                              defaultValue={value}
                            />
                          )}
                        </label>
                      );
                    }
                  )}
                </div>

                {tab === 'trips' && (
                  <label>
                    ID สถานที่ตามลำดับ คั่นด้วยเครื่องหมาย ,

                    <input
                      name="place_ids"
                      defaultValue={
                        Array.isArray(editing.stops)
                          ? editing.stops
                              .map(stop => stop.placeId)
                              .join(',')
                          : ''
                      }
                      required
                      pattern="[0-9, ]+"
                    />

                    <small>
                      แต่ละจุดตั้งเวลาแวะ 60 นาที
                    </small>

                    <details>
                      <summary>ดู ID สถานที่</summary>

                      {allPlaces.length > 0 ? (
                        allPlaces.map(place => (
                          <div key={place.id}>
                            {place.id} — {place.nameTh}
                          </div>
                        ))
                      ) : (
                        <p className="muted">
                          ยังไม่มีข้อมูลสถานที่
                        </p>
                      )}
                    </details>
                  </label>
                )}

                <div className="row">
                  <button disabled={busy}>
                    {busy
                      ? 'กำลังบันทึก…'
                      : 'บันทึกข้อมูล'}
                  </button>

                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setEditing(null)}
                  >
                    ยกเลิก
                  </button>
                </div>
              </form>

              {tab === 'places' && editing.id && (
                <section>
                  <h3>รูปสถานที่</h3>

                  {Array.isArray(editing.images) &&
                  editing.images.length > 0 ? (
                    editing.images.map(image => (
                      <div
                        className="row"
                        key={image.id}
                      >
                        <span className="truncate">
                          {image.imageUrl}
                        </span>

                        <button
                          type="button"
                          className="text-button danger"
                          onClick={() =>
                            removeImage(image.id)
                          }
                        >
                          ลบ
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="muted">
                      ยังไม่มีรูปภาพ
                    </p>
                  )}

                  <form onSubmit={addImage}>
                    <label>
                      URL รูป

                      <input
                        name="image_url"
                        type="url"
                        required
                      />
                    </label>

                    <label>
                      คำบรรยายภาพ

                      <input name="alt_text" />
                    </label>

                    <label className="checkbox">
                      <input
                        name="is_cover"
                        type="checkbox"
                      />

                      ภาพปก
                    </label>

                    <button>เพิ่มรูป</button>
                  </form>
                </section>
              )}
            </div>
          )}

          {!data && !error && (
            <p>กำลังโหลดข้อมูล…</p>
          )}

          {data && tab === 'summary' && (
            <>
              <div className="stats">
                {[
                  ['places', 'สถานที่'],
                  ['users', 'บัญชีทั้งหมด'],
                  ['pendingReports', 'รายงานรอตรวจ'],
                  ['drafts', 'ฉบับร่าง'],
                  ['trips', 'แพลนเที่ยว'],
                ].map(([key, label]) => (
                  <article
                    className="card"
                    key={key}
                  >
                    <p>{label}</p>
                    <strong>{data?.[key] ?? 0}</strong>
                  </article>
                ))}
              </div>

              <div className="card">
                <h3>เริ่มต้นจัดการข้อมูล</h3>

                <p>
                  เพิ่มสถานที่เป็นฉบับร่าง ตรวจสอบเวลาเปิด
                  พิกัด และภาพ
                  ก่อนเปลี่ยนเป็น “เผยแพร่”
                </p>

                <p>
                  บัญชี Admin สร้างจากคำสั่ง
                  create-admin เท่านั้น
                  ไม่มีหน้าสมัคร Admin สาธารณะ
                </p>
              </div>
            </>
          )}

          {Array.isArray(data) &&
            currentFields.length > 0 &&
            !editing && (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>ชื่อ</th>
                      <th>สถานะ / รายละเอียด</th>
                      <th>จัดการ</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.map(row => (
                      <tr key={row.id}>
                        <td>{row.id}</td>

                        <td>
                          {row.nameTh ||
                            row.title ||
                            'ไม่ระบุชื่อ'}
                        </td>

                        <td>
                          {row.publishStatus ||
                            row.region ||
                            row.nameEn ||
                            '—'}

                          {row.province?.nameTh &&
                            ` · ${row.province.nameTh}`}
                        </td>

                        <td>
                          <div className="row">
                            <button
                              type="button"
                              className="secondary"
                              onClick={() =>
                                setEditing(row)
                              }
                            >
                              แก้ไข
                            </button>

                            <button
                              type="button"
                              className="text-button danger"
                              onClick={() =>
                                remove(row.id)
                              }
                            >
                              ลบ
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {data.length === 0 && (
                  <p className="empty">
                    ยังไม่มีข้อมูล
                  </p>
                )}
              </div>
            )}

          {Array.isArray(data) &&
            tab === 'reports' && (
              <div>
                {data.length === 0 && (
                  <p className="card">
                    ยังไม่มีรายงานจากสมาชิก
                  </p>
                )}

                {data.map(report => (
                  <article
                    className="card"
                    key={report.id}
                  >
                    <p className="eyebrow">
                      {report.status ?? 'pending'} ·{' '}
                      {report.reportType ?? 'other'}
                    </p>

                    <h3>
                      {report.place?.nameTh ??
                        'สถานที่ถูกลบหรือไม่พบข้อมูล'}
                    </h3>

                    <p>
                      {report.message ??
                        'ไม่มีรายละเอียด'}
                    </p>

                    <small>
                      จาก{' '}
                      {report.user?.name ??
                        'ไม่พบข้อมูลสมาชิก'}{' '}
                      (
                      {report.user?.email ?? '—'}
                      )
                    </small>

                    <form
                      onSubmit={event =>
                        review(event, report.id)
                      }
                    >
                      <label>
                        สถานะ

                        <select
                          name="status"
                          defaultValue={
                            report.status ?? 'pending'
                          }
                        >
                          {[
                            'pending',
                            'reviewing',
                            'resolved',
                            'rejected',
                          ].map(status => (
                            <option
                              key={status}
                              value={status}
                            >
                              {status}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label>
                        บันทึกผู้ดูแล

                        <textarea
                          name="admin_note"
                          defaultValue={
                            report.adminNote ?? ''
                          }
                        />
                      </label>

                      <button>บันทึกผลตรวจ</button>
                    </form>
                  </article>
                ))}
              </div>
            )}

          {tab === 'validation' && data && (
            <div className="card">
              <p>
                ข้อมูลไม่ครบ {data?.invalid ?? 0} จาก{' '}
                {data?.total ?? 0} สถานที่
              </p>

              {Array.isArray(data?.issues) &&
              data.issues.length > 0 ? (
                data.issues.map(issue => (
                  <p key={issue.id}>
                    #{issue.id}{' '}
                    {issue.name ?? 'ไม่ระบุชื่อ'} (
                    {issue.province ??
                      'ไม่ระบุจังหวัด'}
                    ) — ขาด:{' '}
                    {Array.isArray(issue.missing)
                      ? issue.missing.join(', ')
                      : 'ไม่ระบุ'}
                  </p>
                ))
              ) : (
                <p className="muted">
                  ไม่พบรายการข้อมูลที่ต้องแก้ไข
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </>
  );
}