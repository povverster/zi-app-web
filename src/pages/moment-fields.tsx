import { useState, type InputHTMLAttributes } from 'react'
import { useTranslation } from 'react-i18next'
import {
  hasMoment,
  joinMoment,
  splitMoment,
  zones,
  type MomentParts,
} from '../api/zone-time'
import { Field } from './trading/controls'
import { useBalanceFormat } from './use-balance-format'

type Input = InputHTMLAttributes<HTMLInputElement>

/** Date, time and time zone of one moment. The app adds the UTC offset. */
export function MomentFields({
  value,
  onChange,
  optional = false,
  dayProps,
  timeProps,
}: {
  value: string
  onChange: (value: string) => void
  optional?: boolean
  dayProps?: Input
  timeProps?: Input
}) {
  const { t } = useTranslation()
  const { zone: zoneName } = useBalanceFormat()
  const { day, time, zone } = splitMoment(value)
  // The seconds stay visible while someone edits them.
  const [seconds] = useState(time.length > 5)
  const required = !optional || hasMoment(value)
  const change = (part: Partial<MomentParts>) =>
    onChange(joinMoment({ day, time, zone, ...part }))
  return (
    <>
      <Field
        label="tr.day"
        name="day"
        type="date"
        max="9999-12-31"
        value={day}
        onChange={(e) => change({ day: e.target.value })}
        required={required}
        {...dayProps}
      />
      <Field
        label="tr.time"
        name="time"
        type="time"
        step={seconds || time.length > 5 ? 1 : undefined}
        value={seconds && time.length === 5 ? time + ':00' : time}
        onChange={(e) => change({ time: e.target.value })}
        required={required}
        {...timeProps}
      />
      <label className="field">
        <span>{t('tr.zone')}</span>
        <select
          name="zone"
          value={zone}
          onChange={(e) => change({ zone: e.target.value })}
        >
          {zones.map((known) => (
            <option key={known} value={known}>
              {zoneName(known)}
            </option>
          ))}
          {!zones.some((known) => known === zone) && (
            <option value={zone}>{zoneName(zone)}</option>
          )}
        </select>
      </label>
    </>
  )
}
