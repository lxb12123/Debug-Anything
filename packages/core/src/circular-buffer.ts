export class CircularBuffer {
  private buffer: string[] = [];
  private totalSize = 0;
  private readonly capacity: number;

  constructor(capacityBytes: number) {
    this.capacity = capacityBytes;
  }

  write(data: string): void {
    this.buffer.push(data);
    this.totalSize += data.length;
    while (this.totalSize > this.capacity) {
      const overflow = this.totalSize - this.capacity;
      if (this.buffer[0].length <= overflow) {
        this.totalSize -= this.buffer[0].length;
        this.buffer.shift();
      } else {
        this.buffer[0] = this.buffer[0].slice(overflow);
        this.totalSize = this.capacity;
      }
    }
  }

  read(): string {
    return this.buffer.join('');
  }

  clear(): void {
    this.buffer = [];
    this.totalSize = 0;
  }

  get size(): number {
    return this.totalSize;
  }
}
