export type SupportedLanguage = 'javascript' | 'python' | 'java' | 'cpp' | 'c';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  description: string;
  defaultLanguage: SupportedLanguage;
  createdAt: string;
  updatedAt: string;
  reviewCount?: number;
  averageScore?: number | null;
}

export interface Review {
  id: string;
  userId: string;
  projectId: string;
  projectName?: string;
  language: SupportedLanguage;
  originalCode: string;
  score: number;
  explanation: string;
  readabilityIssues: string[];
  performanceSuggestions: string[];
  bestPractices: string[];
  optimizedCode: string;
  model: string;
  createdAt: string;
}

export interface DashboardStats {
  totalProjects: number;
  totalReviews: number;
  averageScore: number;
  recentReviews: Review[];
}

export interface PaginatedReviewsResponse {
  reviews: Review[];
  total: number;
  page: number;
  totalPages: number;
}

export interface LanguageOption {
  value: SupportedLanguage;
  label: string;
  monacoId: string;
  extension: string;
  sampleCode: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    value: 'javascript',
    label: 'JavaScript',
    monacoId: 'javascript',
    extension: 'js',
    sampleCode: `function sumEvenNumbers(nums) {
  var total = 0;
  for (var i = 0; i < nums.length; i++) {
    if (nums[i] % 2 == 0) {
      total = total + nums[i];
    }
  }
  return total;
}`,
  },
  {
    value: 'python',
    label: 'Python',
    monacoId: 'python',
    extension: 'py',
    sampleCode: `def filter_active_emails(users):
    res = []
    for i in range(len(users)):
        u = users[i]
        if u["active"] == True:
            if u["email"] not in res:
                res.append(u["email"].lower())
    return res`,
  },
  {
    value: 'java',
    label: 'Java',
    monacoId: 'java',
    extension: 'java',
    sampleCode: `import java.util.List;

public class ReportFormatter {
    public static String joinNames(List<String> names) {
        String result = "";
        for (int i = 0; i < names.size(); i++) {
            result = result + names.get(i);
            if (i < names.size() - 1) {
                result = result + ", ";
            }
        }
        return result;
    }
}`,
  },
  {
    value: 'cpp',
    label: 'C++',
    monacoId: 'cpp',
    extension: 'cpp',
    sampleCode: `#include <vector>

bool containsDuplicate(std::vector<int> nums) {
    for (int i = 0; i < nums.size(); i++) {
        for (int j = i + 1; j < nums.size(); j++) {
            if (nums[i] == nums[j]) return true;
        }
    }
    return false;
}`,
  },
  {
    value: 'c',
    label: 'C',
    monacoId: 'c',
    extension: 'c',
    sampleCode: `#include <stdio.h>
#include <string.h>

void copyGreeting(char *dest, const char *name) {
    char buf[32];
    strcpy(buf, "Hello, ");
    strcat(buf, name);
    strcpy(dest, buf);
}`,
  },
];

export const LANGUAGE_MAP: Record<SupportedLanguage, LanguageOption> =
  LANGUAGE_OPTIONS.reduce(
    (acc, item) => {
      acc[item.value] = item;
      return acc;
    },
    {} as Record<SupportedLanguage, LanguageOption>
  );

export function getScoreCategory(score: number): {
  label: string;
  textClass: string;
  strokeHex: string;
  trackHex: string;
} {
  if (score >= 80) {
    return {
      label: 'Strong',
      textClass: 'text-emerald-700',
      strokeHex: '#16A34A',
      trackHex: '#DCFCE7',
    };
  }
  if (score >= 55) {
    return {
      label: 'Fair',
      textClass: 'text-amber-700',
      strokeHex: '#D97706',
      trackHex: '#FEF3C7',
    };
  }
  return {
    label: 'Needs Attention',
    textClass: 'text-red-700',
    strokeHex: '#DC2626',
    trackHex: '#FEE2E2',
  };
}

export function formatRelativeDate(isoString: string): string {
  const date = new Date(isoString);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
