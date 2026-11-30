import Image from "next/image"

export function BankMandiriLogo({
  className = "h-5 w-auto object-contain",
  alt = "Bank Mandiri",
}: {
  className?: string
  alt?: string
}) {
  return (
    <Image
      src="/bank-mandiri-logo.svg"
      alt={alt}
      width={120}
      height={35}
      priority
      className={className}
    />
  )
}
