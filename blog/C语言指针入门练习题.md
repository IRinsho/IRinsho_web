---
draft: true
---
# C语言指针入门练习题

建议先自己做，再对照后面的答案。题目按难度递进，覆盖：取地址/解引用、指针与数组、指针运算、指针作参数、字符串、const、多级指针、函数指针、动态内存。

---

## 一、概念填空（每题 1 分）

1. `&` 运算符的作用是__________，`*` 作用于指针时的作用是__________。
    
2. 在 64 位系统上，`sizeof(int *)` 通常是__________字节。
    
3. 对 `int *p` 执行 `p + 1`，地址实际增加__________字节（假设 `sizeof(int)==4`）。
    
4. 数组名 `arr` 在大多数表达式中会退化为__________。
    
5. `int *a[10]` 表示__________；`int (*b)[10]` 表示__________。
    

---

## 二、读程序写输出（每题 2 分）

**题 1**
```c
int a = 5;
int *p = &a;
*p = 8;
printf("%d %d\n", a, *p);
```
**题 2**
```c
int arr[5] = {1, 2, 3, 4, 5};
int *p = arr + 2;
printf("%d %d %d\n", *p, p[-1], p[2]);
```
**题 3**
```c
int arr[5] = {0, 10, 20, 30, 40};
int *p = arr;
int *q = arr + 4;
printf("%d\n", (int)(q - p));
printf("%d\n", *(p + 3));
```
**题 4**
```c
void f(int *a, int *b)
{
    int *t = a;
    a = b;
    b = t;
}
int main(void)
{
    int x = 1, y = 2;
    f(&x, &y);
    printf("%d %d\n", x, y);
    return 0;
}
```
**题 5**
```c
void f(int *a, int *b)
{
    int t = *a;
    *a = *b;
    *b = t;
}
int main(void)
{
    int x = 1, y = 2;
    f(&x, &y);
    printf("%d %d\n", x, y);
    return 0;
}
```
**题 6**
```c
char s[] = "hello";
char *p = s;
printf("%c %c\n", *p, *(p + 4));
```
**题 7**
```c
int a = 7;
int *p = &a;
int **pp = &p;
**pp = 9;
printf("%d\n", a);
```
**题 8**
```c
int a[3] = {1, 2, 3};
int (*p)[3] = &a;
printf("%d\n", (*p)[1]);
```
**题 9**
```c
int arr[10];
int *p = arr;
printf("%zu %zu\n", sizeof(arr), sizeof(p));
```

**题 10**
```c
char s[] = "abc";
char *p = s;
p++;
printf("%c\n", *p);

```
**题 11**
```c
int a[4] = {1, 2, 3, 4};
int *p = a;
int *q = &a[3];
printf("%d\n", p < q);
```

**题 12**

```c
int add(int a, int b) { return a + b; }
int sub(int a, int b) { return a - b; }
int main(void)
{
    int (*f)(int, int) = add;
    f = sub;
    printf("%d\n", f(5, 3));
    return 0;
}
```

**题 13**
```c
char *names[] = {"li", "wang", "zhao"};
printf("%s\n", names[1]);
printf("%c\n", *(names[2] + 1));

```
**题 14**（判断对错，说明理由）
```c
int a = 1, b = 2;
const int *p = &a;
int * const q = &a;
p = &b;   // A
*p = 3;   // B
q = &b;   // C
*q = 3;   // D
```

---

## 三、改错题（每题 3 分，指出错误并修正）

**题 15**

```c
int *p;
*p = 10;
```

**题 16**
```c
int *get(void)
{
    int x = 10;
    return &x;
}
```
**题 17**
```c
char *p = "hello";
p[0] = 'H';
```

**题 18**
```c
int *p = malloc(10 * sizeof(int));
free(p);
*p = 5;
```

**题 19**
```c
void alloc(int *p)
{
    p = malloc(sizeof(int));
    *p = 42;
}
```
---

## 四、编程题

**题 20（基础）** 用指针实现 `swap(int *a, int *b)`，交换两个 int。

**题 21（数组）** 用指针遍历数组求最大值，函数原型：
```c
int max_arr(const int *arr, int n);
```

**题 22（字符串）** 用指针实现 `my_strlen(const char *s)`，返回字符串长度。

**题 23（数组）** 用两个指针从两端向中间走，原地反转数组：
```c
void reverse(int *a, int n);
```

**题 24（二级指针）** 写一个函数，通过二级指针为外部指针分配内存并赋值：
```c
int alloc_int(int **p, int value);  // 成功返回 0，失败返回 -1
```

**题 25（函数指针）** 用函数指针数组实现简单计算器，支持 `+ - * /`，输入两个数和运算符，输出结果。

---

## 五、参考答案

### 一、概念填空

1. 取地址；通过地址访问（读取/写入）目标对象
    
2. 8
    
3. 4
    
4. 指向首元素的指针
    
5. 指针数组（10 个 `int *`）；数组指针（指向“含 10 个 int 的数组”的指针）
    

### 二、读程序

|题|输出|说明|
|---|---|---|
|1|`8 8`|通过指针改的是同一个 `a`|
|2|`3 2 5`|`p[-1]` 即 `*(p-1)`，等价 `arr[1]`|
|3|`4` 换行 `30`|指针相减得元素个数；`*(p+3)` 是 `arr[3]`|
|4|`1 2`|只交换了形参指针本身，没交换所指内容|
|5|`2 1`|交换的是所指内容|
|6|`h o`|`*(p+4)` 是 `'o'`|
|7|`9`|`**pp` 最终访问到 `a`|
|8|`2`|`(*p)` 是数组，`(*p)[1]` 即 `a[1]`|
|9|`40 8`（64 位）|数组名 `sizeof` 是整数组大小，指针是 8 字节|
|10|`b`|`p` 指向 `s[1]`|
|11|`1`|同一数组内指针可比较大小|
|12|`2`|函数指针重新指向 `sub`|
|13|`wang` 换行 `a`|`names[2]` 是 `"zhao"`，`+1` 指向 `'a'`|
|14|A 对，B 错，C 错，D 对|`const int *` 指向可变、内容不可改；`int * const` 指向不可变、内容可改|

### 三、改错题

**题 15**：`p` 未初始化，是野指针。

```c
int a;
int *p = &a;
*p = 10;
```

或
```c
int *p = malloc(sizeof(int));
if (p) { *p = 10; free(p); }
```

**题 16**：返回局部变量地址，函数返回后 `x` 已失效。
```c
int *get(void)
{
    int *p = malloc(sizeof(int));
    if (p) *p = 10;
    return p;   // 调用者负责 free
}
```

或改成传参：

```c
void get(int *out) { *out = 10; }
```

**题 17**：字符串字面量不可修改，未定义行为。
```c
char s[] = "hello";
s[0] = 'H';

```
**题 18**：释放后继续使用（use-after-free）。

```c
int *p = malloc(10 * sizeof(int));
if (p) {
    free(p);
    p = NULL;
}
```

若还需使用，应在 `free` 前操作。

**题 19**：形参 `p` 是值传递，函数内改的是局部副本，外部指针不变。
```c
void alloc(int **p)
{
    *p = malloc(sizeof(int));
    if (*p) **p = 42;
}
/* 调用：int *q = NULL; alloc(&q); ... free(q); */
```

### 四、编程题参考

**题 20**
```c
void swap(int *a, int *b)
{
    int t = *a;
    *a = *b;
    *b = t;
}
```
**题 21**
```c
int max_arr(const int *arr, int n)
{
    const int *p = arr;
    int m = *p;
    for (p = arr + 1; p < arr + n; p++)
        if (*p > m)
            m = *p;
    return m;
}
```

注意：`n` 应大于 0，可自行加判断。

**题 22**
```c
#include <stddef.h>
size_t my_strlen(const char *s)
{
    const char *p = s;
    while (*p != '\0')
        p++;
    return (size_t)(p - s);
}
```
**题 23**
```c
void reverse(int *a, int n)
{
    int *l = a;
    int *r = a + n - 1;
    while (l < r) {
        int t = *l;
        *l++ = *r;
        *r-- = t;
    }
}
```
**题 24**
```c
#include <stdlib.h>
int alloc_int(int **p, int value)
{
    if (p == NULL)
        return -1;
    *p = malloc(sizeof(int));
    if (*p == NULL)
        return -1;
    **p = value;
    return 0;
}
/* 用法
int *q = NULL;
if (alloc_int(&q, 100) == 0) {
    printf("%d\n", *q);
    free(q);
    q = NULL;
}
*/
```
**题 25**
```c
#include <stdio.h>
int add(int a, int b) { return a + b; }
int sub(int a, int b) { return a - b; }
int mul(int a, int b) { return a * b; }
int divide(int a, int b) { return b != 0 ? a / b : 0; }
int main(void)
{
    int (*ops[])(int, int) = { add, sub, mul, divide };
    const char sym[] = "+-*/";
    int a, b;
    char op;
    printf("输入表达式，如 6 + 3: ");
    if (scanf("%d %c %d", &a, &op, &b) != 3)
        return 1;
    for (int i = 0; i < 4; i++) {
        if (op == sym[i]) {
            printf("%d %c %d = %d\n", a, op, b, ops[i](a, b));
            return 0;
        }
    }
    printf("不支持的运算符\n");
    return 1;
}
```
---

## 六、自测要点

做完后对照检查：

- 能否解释 `*p++`、`(*p)++`、`++*p` 三者的区别？
    
- 能否说清“交换指针”和“交换指针所指内容”的区别？
    
- 能否区分指针数组、数组指针、函数指针、函数指针数组？
    
- 是否养成“初始化、判空、释放后置 NULL”的习惯？
    
