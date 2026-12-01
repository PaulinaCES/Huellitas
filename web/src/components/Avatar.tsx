import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { initials } from '../lib/format'

type AvatarProps = {
  size?: 'sm' | 'md' | 'lg'
  editable?: boolean
  className?: string
}

const SIZES = {
  sm: 'size-8 text-[11px]',
  md: 'size-9 text-xs',
  lg: 'size-12 text-sm',
}

export function Avatar({ size = 'md', editable = false, className = '' }: AvatarProps) {
  const { user, updateAvatar } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [failed, setFailed] = useState(false)
  const src = user?.avatarUrl
  const sizeClass = SIZES[size]

  useEffect(() => {
    setFailed(false)
  }, [src])

  const image = src && !failed ? (
    <img
      src={src}
      alt={user?.name ?? 'Foto de perfil'}
      className="size-full object-cover"
      onError={() => setFailed(true)}
    />
  ) : (
    <span>{user ? initials(user.name) : '?'}</span>
  )

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Selecciona una imagen')
      return
    }
    if (file.size > 2_000_000) {
      setError('La imagen debe pesar menos de 2 MB')
      return
    }
    setBusy(true)
    setError('')
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
        reader.readAsDataURL(file)
      })
      await updateAvatar(dataUrl)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (!editable) {
    return (
      <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-brand-100 font-bold text-brand-800 ${sizeClass} ${className}`}>
        {image}
      </span>
    )
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        title="Cambiar foto de perfil"
        aria-label="Cambiar foto de perfil"
        className={`group relative grid place-items-center overflow-hidden rounded-full bg-brand-100 font-bold text-brand-800 ring-2 ring-white transition hover:ring-brand-300 ${sizeClass} ${className}`}
      >
        {image}
        <span className="absolute inset-x-0 bottom-0 flex h-1/3 items-center justify-center bg-slate-900/45 text-white opacity-0 transition group-hover:opacity-100">
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleChange}
        className="hidden"
        aria-label="Seleccionar foto de perfil"
      />
      {error && (
        <span role="alert" className="absolute left-1/2 top-full z-50 mt-1 w-40 -translate-x-1/2 rounded-lg bg-rose-600 px-2 py-1 text-center text-[11px] text-white shadow-lg">
          {error}
        </span>
      )}
    </div>
  )
}
