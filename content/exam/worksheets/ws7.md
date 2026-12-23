---
title: "Worksheet 7: groups"
description: Worksheet VII problems with collapsible solutions.
---

# Worksheet 7: groups

Topic: groups, orders of elements, additive and multiplicative notation, $\mathbb Z_N^\times$. Background is on the [groups page](/topics/08-groups). All assignments use multiplicative notation, with neutral element $1$.

## Assignment 1

Let $G$ be a group. Prove that for every element $x$ there exists a unique inverse.

<details>
<summary>Hint</summary>

Assume two inverses $y_1, y_2$ of the same $x$. Start from $y_1$ and insert a $1$ written as $x \cdot y_2$.

</details>

<details>
<summary>Solution</summary>

Existence is part of the group axioms, so only uniqueness needs a proof. Assume $y_1$ and $y_2$ are both inverses of $x$:

$$
x \cdot y_1 = 1 = y_1 \cdot x \qquad\text{and}\qquad x \cdot y_2 = 1 = y_2 \cdot x .
$$

Then

$$
y_1 = y_1 \cdot 1 = y_1 \cdot (x \cdot y_2) = (y_1 \cdot x) \cdot y_2 = 1 \cdot y_2 = y_2 .
$$

Step by step: $1$ is neutral, then $1$ is replaced by $x \cdot y_2$ (here $y_2$ is a right inverse of $x$), then associativity moves the brackets, then $y_1 \cdot x = 1$ (here $y_1$ is a left inverse of $x$), then $1$ is neutral again. So the two inverses are equal.

</details>

## Assignment 2

Compute the orders of all elements of the group $\mathbb Z_9^\times$ (multiplicative group of integers modulo 9).

<details>
<summary>Solution</summary>

$\mathbb Z_9^\times$ contains the residues coprime to $9$, i.e. not divisible by $3$:

$$
\mathbb Z_9^\times = \{1, 2, 4, 5, 7, 8\}, \qquad |\mathbb Z_9^\times| = \varphi(9) = 6 .
$$

The order of $a$ is the smallest $t \ge 1$ with $a^t \equiv 1 \pmod 9$. Compute powers until $1$ appears, reducing mod $9$ after each multiplication.

- $1$: $1^1 = 1$, so $\operatorname{ord}(1) = 1$.
- $2$: $2, 4, 8, 16 \equiv 7, 2 \cdot 7 = 14 \equiv 5, 2 \cdot 5 = 10 \equiv 1$. The first $1$ is $2^6$, so $\operatorname{ord}(2) = 6$.
- $4$: $4^2 = 16 \equiv 7$, $4^3 = 4 \cdot 7 = 28 \equiv 1$, so $\operatorname{ord}(4) = 3$.
- $5$: $5^2 = 25 \equiv 7$, $5^3 = 35 \equiv 8$, $5^4 = 40 \equiv 4$, $5^5 = 20 \equiv 2$, $5^6 = 10 \equiv 1$, so $\operatorname{ord}(5) = 6$.
- $7$: $7^2 = 49 \equiv 4$, $7^3 = 28 \equiv 1$, so $\operatorname{ord}(7) = 3$.
- $8$: $8^2 = 64 \equiv 1$, so $\operatorname{ord}(8) = 2$.

| element | 1 | 2 | 4 | 5 | 7 | 8 |
|---|---|---|---|---|---|---|
| order | 1 | 6 | 3 | 6 | 3 | 2 |

Checks: every order divides $|G| = 6$ (Lagrange), and $2$ and $5$ have order $6$, so they generate the group, which is therefore cyclic. The official solution lists the powers and does not point out these consistency checks.

</details>

## Assignment 3

Let $G$ be a group and $x \in G$. Assume the order of $x$ is an even number $k$. Show that $x^{k/2}$ has order $2$.

<details>
<summary>Hint</summary>

Write $k = 2m$ and look at the square of $x^m$. Then exclude order $1$.

</details>

<details>
<summary>Solution</summary>

Since $k$ is even, $k = 2m$ with $m = k/2$ a positive integer. Consider $x^m$.

**Its square is $1$.**

$$
(x^m)^2 = x^{2m} = x^k = 1 .
$$

So $\operatorname{ord}(x^m) \le 2$. (The official solution writes "$\le 2$"; the order is a positive integer, so it is $1$ or $2$.)

**It is not $1$.** If $\operatorname{ord}(x^m) = 1$, then $x^m = 1$ with $0 < m < k$. That contradicts $k$ being the smallest positive exponent with $x^k = 1$. (The official solution phrases this as "$\operatorname{ord}(x) \le m$", the same thing.)

Hence $\operatorname{ord}(x^{k/2}) = 2$.

</details>

## Assignment 4

Let $G$ be a group, $g \in G$, and $i, j, k$ non-negative integers. Let $y = h^i$, where $h$ is the inverse of $g$. Let $n = i \cdot j + k$. Show that $g^n \cdot y^j = g^k$.

<details>
<summary>Solution</summary>

Since $h = g^{-1}$, we get $y = h^i = (g^{-1})^i = g^{-i}$. Then $y^j = g^{-ij}$, and

$$
g^n \cdot y^j = g^{ij + k} \cdot g^{-ij} = g^{ij + k - ij} = g^k .
$$

The exponent rules used are $(g^a)^b = g^{ab}$ and $g^a \cdot g^b = g^{a+b}$, valid for all integers $a, b$ in any group. The official solution applies them without naming them.

</details>

## Assignment 5

Rewrite the following formula, given in multiplicative notation, in additive group notation. The dot "$\cdot$" is overloaded: in the exponents it is integer multiplication, elsewhere it is the group operation.

$$
x^{m\cdot(i+j)} = y^{m\cdot i} \cdot z^{j-1}
$$

<details>
<summary>Solution</summary>

Translation table: group operation $\cdot$ becomes $+$, and the power $a^n$ becomes the $n$-fold sum $n \cdot a$ ($n$ copies of $a$ added together). The result:

$$
(m \cdot (i+j)) \cdot x = (m \cdot i) \cdot y + (j-1) \cdot z .
$$

The symbols are overloaded again, in different roles:

- "$\cdot$" between an integer and a group element means repeated addition of the element. Between two integers it is ordinary multiplication.
- "$+$" on the right-hand side, between group elements, is the group operation. The "$+$" in $i + j$ and the "$-$" in $j - 1$ are integer addition and subtraction.

</details>

## Assignment 6

Let $N \ge 3$ be an integer. Prove that $N$ and $N-1$ are coprime.

<details>
<summary>Hint</summary>

Assume a common divisor $d \ge 2$ and subtract the two equations that say it divides both.

</details>

<details>
<summary>Solution</summary>

Suppose for contradiction that they are not coprime. Then some integer $d \ge 2$ divides both, so there are integers $k, \ell$ with

$$
N = k \cdot d, \qquad N - 1 = \ell \cdot d .
$$

Since $N > N - 1$, also $k > \ell$, i.e. $k - \ell \ge 1$. Subtracting the second equation from the first:

$$
1 = (k - \ell) \cdot d, \qquad\text{with } k - \ell \ge 1 \text{ and } d \ge 2 .
$$

The right-hand side is at least $2$, a contradiction. So $\gcd(N, N-1) = 1$.

(A shorter route: any common divisor divides the difference $N - (N-1) = 1$.)

</details>

## Assignment 7

Let $N \ge 3$ be an integer. Prove that $\mathbb Z_N^\times$ contains an element of order $2$. (The previous assignment may help.)

<details>
<summary>Hint</summary>

Try the element $N - 1$, which is $-1 \bmod N$.

</details>

<details>
<summary>Solution</summary>

**It is in the group.** By Assignment 6, $\gcd(N-1, N) = 1$, so $N - 1 \in \mathbb Z_N^\times$.

**Its square is $1$.**

$$
(N-1)^2 = N^2 - 2N + 1 \equiv 1 \pmod N ,
$$

because $N^2$ and $2N$ are both divisible by $N$. (Equivalent: $N - 1 \equiv -1$ and $(-1)^2 = 1$.)

**It is not $1$.** The official solution does not state this step explicitly. Since $N \ge 3$, we have $N - 1 \ge 2$ and $N - 1 < N$, so $N - 1 \not\equiv 1 \pmod N$. The order is therefore not $1$, and as the square is $1$, the order is exactly $2$. For $N = 2$ the argument fails, because $N - 1 = 1$ is the neutral element, which is why the assumption $N \ge 3$ is needed.

</details>
