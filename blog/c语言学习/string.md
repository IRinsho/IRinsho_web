---
draft: true
---
strlen
strcpy
strncpy
strcat
strncat
strcmp
strncmp
strchr
strrchr
strstr
strtok
strerror
```c
/* 去掉 fgets 留下的换行符 */
    str[strcspn(str, "\r\n")] = '\0';
```