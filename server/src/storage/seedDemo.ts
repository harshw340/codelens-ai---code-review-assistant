import bcrypt from 'bcryptjs';
import { hasMongoUri } from '../config/env.js';
import { signAuthToken, type AuthResponse } from '../services/auth.service.js';
import { ProjectRepository, ReviewRepository, UserRepository } from './repository.js';
import { ApiError } from '../utils/ApiError.js';

const DEMO_EMAIL = 'demo@codelens.local';

export async function getOrCreateDemoSession(): Promise<AuthResponse> {
  if (hasMongoUri()) {
    throw new ApiError(404, 'Demo workspace is only available when MONGO_URI is not configured');
  }

  let user = await UserRepository.findByEmail(DEMO_EMAIL, false);
  if (!user) {
    const randomHash = await bcrypt.hash(`demo-${Date.now()}-${Math.random()}`, 8);
    user = await UserRepository.create({
      name: 'Alex Rivera',
      email: DEMO_EMAIL,
      passwordHash: randomHash,
    });

    const jsProject = await ProjectRepository.create({
      userId: user.id,
      name: 'Checkout Billing Service',
      description: 'Order total calculations, promo discount pipelines, and webhook handlers.',
      defaultLanguage: 'javascript',
    });

    const pyProject = await ProjectRepository.create({
      userId: user.id,
      name: 'ETL Telemetry Pipeline',
      description: 'Batch CSV ingestion, deduplication, and anomaly detection workers.',
      defaultLanguage: 'python',
    });

    const cppProject = await ProjectRepository.create({
      userId: user.id,
      name: 'Graph Routing Engine',
      description: 'Shortest-path spatial index and priority queue traversal utilities.',
      defaultLanguage: 'cpp',
    });

    const now = Date.now();

    await ReviewRepository.create({
      userId: user.id,
      projectId: jsProject.id,
      projectName: jsProject.name,
      language: 'javascript',
      originalCode: `function calcTotal(items, disc) {
  var total = 0;
  for (var i = 0; i < items.length; i++) {
    total = total + items[i].price * items[i].qty;
  }
  if (disc) {
    total = total - (total * disc / 100);
  }
  return total;
}`,
      score: 74,
      explanation:
        'Calculates the subtotal across an array of line items and applies an optional percentage discount. Works for valid positive inputs, though it uses legacy var declarations and lacks defensive input validation.',
      readabilityIssues: [
        'Parameter name "disc" is abbreviated; prefer "discountPercent" for self-documenting code.',
        'Replace legacy "var" declarations with block-scoped "const" and "let" to prevent hoisting bugs.',
      ],
      performanceSuggestions: [
        'Use Array.prototype.reduce or a single clean for..of loop to accumulate totals without index lookups.',
      ],
      bestPractices: [
        'Validate that "items" is an array and that prices/quantities are finite non-negative numbers.',
        'Clamp "discountPercent" between 0 and 100 to prevent negative order totals.',
        'Round currency results to two decimal places or compute in integer cents to avoid floating-point drift.',
      ],
      optimizedCode: `function calculateOrderTotal(items, discountPercent = 0) {
  if (!Array.isArray(items)) {
    throw new TypeError('items must be an array');
  }

  const clampedDiscount = Math.min(100, Math.max(0, Number(discountPercent) || 0));

  const subtotalCents = items.reduce((sum, item) => {
    const price = Number(item?.price);
    const qty = Number(item?.qty);
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(qty) || qty < 0) {
      throw new RangeError('Each item must have a valid non-negative price and qty');
    }
    return sum + Math.round(price * 100) * qty;
  }, 0);

  const finalCents = Math.round(subtotalCents * (1 - clampedDiscount / 100));
  return finalCents / 100;
}`,
      model: 'gemini-4-hydrogen',
      createdAt: new Date(now - 1000 * 60 * 42).toISOString(),
    });

    await ReviewRepository.create({
      userId: user.id,
      projectId: pyProject.id,
      projectName: pyProject.name,
      language: 'python',
      originalCode: `def find_duplicates(records):
    dups = []
    for i in range(len(records)):
        for j in range(i + 1, len(records)):
            if records[i] == records[j] and records[i] not in dups:
                dups.append(records[i])
    return dups`,
      score: 61,
      explanation:
        'Returns unique duplicate values from a sequence using nested index loops. Functional on small lists, but quadratic time complexity degrades rapidly on production datasets.',
      readabilityIssues: [
        'Use descriptive variable names like "duplicates" instead of "dups".',
        'Add Python type annotations for input iterables and return values.',
      ],
      performanceSuggestions: [
        'Nested loops plus membership checks on a list yield O(n^2) time complexity; switch to a seen set for O(n) linear scans.',
        'Avoid O(k) linear scans with "records[i] not in dups" by tracking already-recorded duplicates in a second set.',
      ],
      bestPractices: [
        'Accept any Iterable[Hashable] rather than indexing with range(len(...)).',
        'Preserve first-duplicate encounter order deterministically.',
      ],
      optimizedCode: `from collections.abc import Hashable, Iterable
from typing import TypeVar

T = TypeVar("T", bound=Hashable)


def find_duplicates(records: Iterable[T]) -> list[T]:
    seen: set[T] = set()
    added: set[T] = set()
    duplicates: list[T] = []

    for record in records:
        if record in seen:
            if record not in added:
                added.add(record)
                duplicates.append(record)
        else:
            seen.add(record)

    return duplicates`,
      model: 'gemini-4-hydrogen',
      createdAt: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
    });

    await ReviewRepository.create({
      userId: user.id,
      projectId: cppProject.id,
      projectName: cppProject.name,
      language: 'cpp',
      originalCode: `#include <vector>
#include <algorithm>

int maxProfit(std::vector<int> prices) {
    int best = 0;
    for (int i = 0; i < prices.size(); i++) {
        for (int j = i + 1; j < prices.size(); j++) {
            if (prices[j] - prices[i] > best) {
                best = prices[j] - prices[i];
            }
        }
    }
    return best;
}`,
      score: 82,
      explanation:
        'Computes the maximum single-transaction profit from a vector of daily prices by testing every buy/sell pair. Clean and readable, though it copies the vector by value and runs in quadratic time.',
      readabilityIssues: [
        'Signed/unsigned comparison between "int i" and "prices.size()" (size_t) triggers compiler warnings under -Wall.',
      ],
      performanceSuggestions: [
        'Pass "prices" by const reference (const std::vector<int>&) to avoid copying the entire array on each call.',
        'Track the running minimum price in a single O(n) pass instead of nested O(n^2) loops.',
      ],
      bestPractices: [
        'Handle empty input vectors explicitly before indexing.',
        'Use std::min and std::max with a range-based for loop for idiomatic modern C++.',
      ],
      optimizedCode: `#include <algorithm>
#include <limits>
#include <vector>

int maxProfit(const std::vector<int>& prices) {
    if (prices.empty()) {
        return 0;
    }

    int minPrice = std::numeric_limits<int>::max();
    int bestProfit = 0;

    for (int price : prices) {
        minPrice = std::min(minPrice, price);
        bestProfit = std::max(bestProfit, price - minPrice);
    }

    return bestProfit;
}`,
      model: 'gemini-4-hydrogen',
      createdAt: new Date(now - 1000 * 60 * 60 * 22).toISOString(),
    });

    await ReviewRepository.create({
      userId: user.id,
      projectId: jsProject.id,
      projectName: jsProject.name,
      language: 'javascript',
      originalCode: `async function fetchUserProfiles(ids) {
  const results = [];
  for (const id of ids) {
    const res = await fetch('/api/users/' + id);
    const json = await res.json();
    results.push(json);
  }
  return results;
}`,
      score: 88,
      explanation:
        'Fetches user profile records for a list of IDs sequentially via the Fetch API. Clear intent, but sequential awaits introduce avoidable latency and HTTP errors are not checked.',
      readabilityIssues: [
        'Use template literals and encodeURIComponent(id) when interpolating path parameters.',
      ],
      performanceSuggestions: [
        'Run independent requests concurrently with Promise.all (or bounded concurrency) instead of awaiting inside a sequential loop.',
      ],
      bestPractices: [
        'Check res.ok before calling res.json() so 4xx/5xx responses fail explicitly.',
        'Support an optional AbortSignal for request cancellation.',
      ],
      optimizedCode: `async function fetchUserProfiles(ids, { signal } = {}) {
  if (!Array.isArray(ids) || ids.length === 0) {
    return [];
  }

  return Promise.all(
    ids.map(async (id) => {
      const response = await fetch(\`/api/users/\${encodeURIComponent(String(id))}\`, {
        signal,
      });
      if (!response.ok) {
        throw new Error(\`Failed to load user \${id}: HTTP \${response.status}\`);
      }
      return response.json();
    })
  );
}`,
      model: 'gemini-4-hydrogen',
      createdAt: new Date(now - 1000 * 60 * 60 * 48).toISOString(),
    });
  }

  const token = signAuthToken(user.id);
  return { token, user };
}
