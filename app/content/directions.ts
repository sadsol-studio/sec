import type { Locale } from "./course-schema";

export const directions = [
  {
    "id": "foundations",
    "title": {
      "ru": "Фундамент",
      "en": "Foundations"
    },
    "short": {
      "ru": "Основы",
      "en": "Basics"
    }
  },
  {
    "id": "programming",
    "title": {
      "ru": "Программирование",
      "en": "Programming"
    },
    "short": {
      "ru": "Код",
      "en": "Code"
    }
  },
  {
    "id": "network",
    "title": {
      "ru": "Сети и протоколы",
      "en": "Networks and protocols"
    },
    "short": {
      "ru": "Сети",
      "en": "Network"
    }
  },
  {
    "id": "security-audit",
    "title": {
      "ru": "Аудит и Pentest",
      "en": "Security audit and Pentest"
    },
    "short": {
      "ru": "Аудит",
      "en": "Audit"
    }
  },
  {
    "id": "red-team",
    "title": {
      "ru": "Red Team",
      "en": "Red Team"
    },
    "short": {
      "ru": "Red",
      "en": "Red"
    }
  },
  {
    "id": "soc",
    "title": {
      "ru": "SOC / Blue Team",
      "en": "SOC / Blue Team"
    },
    "short": {
      "ru": "SOC",
      "en": "SOC"
    }
  },
  {
    "id": "purple-team",
    "title": {
      "ru": "Purple Team",
      "en": "Purple Team"
    },
    "short": {
      "ru": "Purple",
      "en": "Purple"
    }
  },
  {
    "id": "devsecops",
    "title": {
      "ru": "DevSecOps",
      "en": "DevSecOps"
    },
    "short": {
      "ru": "DevSec",
      "en": "DevSec"
    }
  },
  {
    "id": "appsec",
    "title": {
      "ru": "AppSec",
      "en": "AppSec"
    },
    "short": {
      "ru": "AppSec",
      "en": "AppSec"
    }
  },
  {
    "id": "crypto",
    "title": {
      "ru": "Криптография",
      "en": "Cryptography"
    },
    "short": {
      "ru": "Крипто",
      "en": "Crypto"
    }
  },
  {
    "id": "dfir",
    "title": {
      "ru": "DFIR",
      "en": "DFIR"
    },
    "short": {
      "ru": "DFIR",
      "en": "DFIR"
    }
  },
  {
    "id": "cloud",
    "title": {
      "ru": "Cloud Security",
      "en": "Cloud Security"
    },
    "short": {
      "ru": "Cloud",
      "en": "Cloud"
    }
  },
  {
    "id": "grc",
    "title": {
      "ru": "GRC и управление рисками",
      "en": "GRC and risk management"
    },
    "short": {
      "ru": "GRC",
      "en": "GRC"
    }
  },
  {
    "id": "security-engineering",
    "title": {
      "ru": "Security Engineering",
      "en": "Security Engineering"
    },
    "short": {
      "ru": "Eng",
      "en": "Eng"
    }
  },
  {
    "id": "ai-security",
    "title": {
      "ru": "Безопасность AI",
      "en": "AI Security"
    },
    "short": {
      "ru": "AI Sec",
      "en": "AI Sec"
    }
  }
] as const;
export type DirectionId=(typeof directions)[number]["id"];
export function directionIdForCourse(id:string):DirectionId|undefined{return directions.find(d=>d.id===id)?.id;}
export function directionName(id:string,locale:Locale){return directions.find(d=>d.id===id)?.title[locale]??id;}
