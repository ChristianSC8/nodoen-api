import { getConfig } from '../../config'

const RESET = '\x1b[0m'
const CYAN = '\x1b[36m'
const GRAY = '\x1b[90m'
const WHITE = '\x1b[97m'

const ascii = `
${CYAN}███╗   ██╗ ██████╗ ██████╗ ███████╗███████╗███╗   ██╗
████╗  ██║██╔═══██╗██╔══██╗██╔════╝██╔════╝████╗  ██║
██╔██╗ ██║██║   ██║██║  ██║█████╗  █████╗  ██╔██╗ ██║
██║╚██╗██║██║   ██║██║  ██║██╔══╝  ██╔══╝  ██║╚██╗██║
██║ ╚████║╚██████╔╝██████╔╝███████╗███████╗██║ ╚████║
╚═╝  ╚═══╝ ╚═════╝ ╚═════╝ ╚══════╝╚══════╝╚═╝  ╚═══╝${RESET}`

export function printBanner(): void {
  const { port, logLevel } = getConfig()

  console.log(ascii)
  console.log(`  ${GRAY}--------------------------------------------------${RESET}`)
  console.log(`  ${WHITE}Port:${RESET}       ${CYAN}${port}${RESET}`)
  console.log(`  ${WHITE}Log level:${RESET}  ${CYAN}${logLevel}${RESET}`)
  console.log(`  ${GRAY}--------------------------------------------------${RESET}`)
  console.log(`  ${WHITE}server started${RESET}`)
  console.log()
}
