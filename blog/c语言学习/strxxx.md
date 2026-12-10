---
draft: false
tags:
  - C语言
cssclasses:
date: 2026-11-21
cover: p3.png
summary: strxxx
title: strxxx
category: c语言学习
---
### 一、 求长度

#### 1. `strlen` (String Length)

- **作用**：计算字符串的长度。
    
- **关键点**：从起始位置开始数，**遇到 `\0` 就停止**，返回的数值不包含 `\0`。
    
- **示例**：`char s[] = "hello";`，`strlen(s)` 的结果是 `5`。
    

---

### 二、 复制 (Copy)

#### 2. `strcpy` (String Copy)

- **作用**：把源字符串（包括 `\0`）完整地复制到目标字符数组中。
    
- **危险点**：**极其危险！** 它不检查目标数组够不够大，如果目标数组太小，会导致**缓冲区溢出（Buffer Overflow）**。
    

#### 3. `strncpy` (String 'n' Copy)

- **作用**：安全版的复制，只复制前 `n` 个字符。
    
- **关键点**：如果源字符串长度小于 `n`，它会在后面用 `\0` 补齐。**但注意**，如果源字符串长度大于等于 `n`，它**不会**在目标末尾自动加 `\0`，需要你手动加。
    

---

### 三、 拼接 (Concatenate)

#### 4. `strcat` (String Concatenate)

- **作用**：把源字符串追加到目标字符串的**末尾**（会覆盖目标原本的 `\0`）。
    
- **危险点**：同样不检查目标数组剩余空间，容易溢出。
    

#### 5. `strncat` (String 'n' Concatenate)

- **作用**：安全版的拼接，最多只把源字符串的前 `n` 个字符拼接到目标末尾。
    
- **关键点**：它会自动在拼接后的末尾加上 `\0`，非常安全。
    

---

### 四、 比较 (Compare)

#### 6. `strcmp` (String Compare)

- **作用**：按 ASCII 码值，**逐字符**比较两个字符串。
    
- **返回值**：
    
    - 相等：返回 `0`
        
    - 字符串1 > 字符串2：返回 **正数**（大于0）
        
    - 字符串1 < 字符串2：返回 **负数**（小于0）
        
- **注意**：不能用 `if(str1 == str2)`，因为数组名是地址，比较的是内存地址，必须用 `strcmp`。
    

#### 7. `strncmp` (String 'n' Compare)

- **作用**：只比较前 `n` 个字符。
    

---

### 五、 查找 (Search)

#### 8. `strchr` (String Character)

- **作用**：在字符串中**从左往右**查找某个**字符**第一次出现的位置。
    
- **返回值**：找到了返回指向该字符的**指针**，找不到返回 `NULL`。
    

#### 9. `strrchr` (String Reverse Character)

- **作用**：在字符串中**从右往左**（或者叫找最后一次出现）查找某个**字符**。
    
- **返回值**：同上，找不到返回 `NULL`。
    

#### 10. `strstr` (String Substring)

- **作用**：查找**子字符串**（一段连续字符）第一次出现的位置。
    
- **返回值**：找到了返回指向子串起始位置的指针，找不到返回 `NULL`。
    

---

### 六、 切割与报错

#### 11. `strtok` (String Tokenize)

- **作用**：根据指定的**分隔符**，把字符串切成一段一段的（Token）。
    
- **注意**：
    
    - 它会**直接修改**原字符串（把分隔符变成 `\0`）。
        
    - 第一次调用时传入原字符串，后面继续切分时，**第一个参数要传 `NULL`**。
        

#### 12. `strerror` (String Error)

- **作用**：根据传入的错误码（通常是全局变量 `errno`），返回一个描述该错误的字符串（英文）。
    
- **用途**：调试时非常有用，可以告诉你为什么文件打不开。

---
```c
#include <stdio.h>
#include <string.h>

int main() {
    char str1[50] = "Hello";
    char str2[50] = "World";
    char str3[50];

    // 1. strlen
    printf("str1 长度: %zu\n", strlen(str1)); // 5

    // 2. strcpy / strncpy
    strcpy(str3, str1);
    printf("复制后 str3: %s\n", str3); // Hello

    // 3. strcat
    strcat(str3, str2);
    printf("拼接后 str3: %s\n", str3); // HelloWorld

    // 4. strcmp
    if (strcmp(str1, str2) == 0) {
        printf("相等\n");
    } else {
        printf("不相等\n");
    }

    // 5. strchr
    char *p = strchr(str1, 'l'); // 找 'l'
    if (p != NULL) {
        printf("找到 'l'，位置之后的字符串是: %s\n", p); // llo
    }

    // 6. strstr
    char *s = strstr(str3, "World"); // 找子串
    if (s != NULL) {
        printf("找到子串，位置之后的字符串是: %s\n", s); // World
    }

    // 7. strtok
    char sentence[] = "apple,banana,orange";
    char *token = strtok(sentence, ","); // 第一次传原字符串
    while (token != NULL) {
        printf("切分出的词: %s\n", token);
        token = strtok(NULL, ",");       // 之后传 NULL
    }

    return 0;
}
```
---
```c
/* 去掉 fgets 留下的换行符 */
    str[strcspn(str, "\r\n")] = '\0';
```

```dataview
LIST
FROM #C语言
SORT date DESC
```