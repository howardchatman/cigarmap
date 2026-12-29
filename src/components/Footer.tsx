import Link from "next/link";
import Image from "next/image";
import wordmark from "./cigarmap.webp";

export function Footer() {
  return (
    <footer className="bg-[#0d100f] text-[#fff8e9] py-12 border-t border-white/10">
      <div className="w-[88%] max-w-[1320px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="block mb-4 w-[208px] max-w-full">
              <Image
                src={wordmark}
                alt="CigarMap.net home"
                unoptimized
                className="block h-auto w-full"
              />
            </Link>
            <p className="text-[#fff8e9]/70 max-w-md">
              Your global directory for cigar lounges, cigar bars, and cigar
              culture. Discover the best cigar spots in every city.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold mb-4 text-primary">Explore</h4>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/cities"
                  className="text-[#fff8e9]/70 hover:text-primary transition-colors"
                >
                  All Cities
                </Link>
              </li>
              <li>
                <Link
                  href="/add-lounge"
                  className="text-[#fff8e9]/70 hover:text-primary transition-colors"
                >
                  Add a Lounge
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold mb-4 text-primary">Company</h4>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/about"
                  className="text-[#fff8e9]/70 hover:text-primary transition-colors"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-[#fff8e9]/70 hover:text-primary transition-colors"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border/50 mt-8 pt-8 text-center text-[#fff8e9]/50">
          <p>
            &copy; {new Date().getFullYear()} CigarMap.net. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
